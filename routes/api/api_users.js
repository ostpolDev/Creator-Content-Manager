const router = require('express').Router();
const { body, validationResult } = require('express-validator');
const encryption = require('../../modules/encryption');
const { knex } = require('../../modules/database');
const passport = require('passport');
const validation = require('../../modules/validation');
const logger = require('../../modules/logger');
const { GetCachedNumber } = require('../../modules/numberCache');
const fs = require('fs');
const path = require('path');
const paths = require('../../modules/paths');

router.post("/register", validation.ensureNotAuthenticated, [
    body("username", "Username is required").notEmpty(),
    body("username", "Username cannot be longer than 64 characters").isLength({max: 64}),
    body("username", "Username cannot contain special characters").isAlphanumeric(),
    body("password", "Password is required").notEmpty(),
    body("name", "Name cannot be longer than 128 characters").isLength({max: 128})
], async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({success: false, msg: errors.array().map(x => ({msg: x.msg, field: x.path}))});
    }

    let username = req.body.username;
    let password = req.body.password;
    let name = req.body.name;

    try {

        let hash = await encryption.HashPassword(password);

        let usernameExistCheck = await knex("users").select("username").where({username: username.toLowerCase().trim()}).limit(1);
        if (usernameExistCheck[0]) {
            return res.status(400).json({success: false, msg: "This username is already in use"});
        }

        let newUser = await knex("users").insert({
            username: username.toLowerCase().trim(),
            display_name: username,
            name,
            password: hash
        }, "id");

        if (!newUser[0]) {
            return next(new Error("Failed to insert new user"));
        }

        return res.status(200).json({success: true, redirect: "/users/login?r_s=1"});

    } catch (e) {
        return next(e);
    }
})

router.post("/login", validation.ensureNotAuthenticated, passport.authenticate("local", { 
    failureMessage: true
}), (req, res) => {
    return res.status(200).json({ success: true });
})

router.post("/logout", validation.ensureAuthenticated, (req, res, next) => {
    req.logout((err) => {
        if (err) {
            logger.error(err);
        }
        return res.status(200).json({ success: true });
    })
})

router.get("/list", validation.ensureAuthenticated, async (req, res, next) => {
    try {
        let search = req.query.q;
        let limit = req.query.limit;
        let skip = req.query.skip;
        let exclude = req.query.exclude;
        let channel = req.query.channel;
        let playlist = req.query.playlist;
        
        if (isNaN(limit) || limit < 0 || limit > 200) {
            limit = 50;
        }
        if (isNaN(skip) || skip < 0) {
            skip = 0;
        }
        if (exclude) {
            exclude = exclude.split(",");
        }

        if (channel) {
            let channelUsers = await knex("channel_members").where({channel})
                .innerJoin("users", "users.id", "=", "channel_members.user")
                .select("users.username");

            if (channelUsers.length > 0) {
                exclude = channelUsers.map(x => x.username);
            }
        } else if (playlist) {
            let playlistUsers = await knex("playlist_users").where({"playlist_users.id": playlist})
                .innerJoin("users", "users.id", "=", "playlist_users.user_id")
                .select("users.username");

            if (playlistUsers.length > 0) {
                exclude = playlistUsers.map(x => x.username);
            }
        }

        let userQuery = knex("users").limit(limit).offset(skip).select([
            "username", "display_name", "name", "created_at", "level", "asset_count"
            ]);

        if (exclude) {
            userQuery.whereNotIn("username", exclude);
        }

        if (search) {
            userQuery.whereILike("username", `%${search}%`).orWhereILike("name", `%${search}%`)
        }

        userQuery.then((users) => {
            return res.status(200).json({success: true, items: users.map(x => ({
                ...x,
                isCurrent: x.username == req.user.username
            })), reachedEnd: users.length < limit});
        }).catch(e => {
            return next(e);
        })
    } catch (e) {
        return next(e);
    }
})

router.get("/count", async (req, res, next) => {
    try {

        const userCount = await GetCachedNumber("user_count", async () => {
            const userCount = await knex("users").count("id as CNT");
            return userCount[0].CNT;
        })

        return res.status(200).json({ success: true, count: userCount });

    } catch (e) {
        return next(e);
    }
})

router.get("/fullinfo/:username", async (req, res, next) => {
    try {

        const user = await knex("users").where({username: req.params.username}).limit(1)
            .select(["id", "username", "display_name", "name", "created_at", "level", "asset_count", "favorite_count"]);
        if (!user[0]) {
            return next();
        }
        
        const totalDownloadCount = await GetCachedNumber(`U:${user[0].id}-total-downloads`, async () => {
            let newCount = await knex("downloads").where({ user: user[0].id }).sum("count");
            return newCount.sum || 0;
        })

        return res.status(200).json({ success: true, user: { ...user[0], downloads: totalDownloadCount, isMe: user[0].id == req.user.id } });

    } catch (e) {
        return next(e);
    }
})

router.post("/edit", async (req, res, next) => {
    const name = req.body.name;
    const display_name = req.body.display_name;

    if (name && (typeof name !== 'string' || name.length > 128)) {
        return res.status(400).json({ success: false, msg: "Invalid name" });
    }
    
    if (!display_name || typeof display_name !== 'string' || display_name.length <= 0 || display_name.length > 64) {
        return res.status(400).json({ success: false, msg: "Invalid display name" });
    }

    try {

        const user = await knex("users").where({id: req.user.id}).limit(1).update({
            name,
            display_name,
            updated_at: new Date()
        }).returning(["id", "username", "display_name", "name"]);

        if (!user[0]) {
            return res.status(404).json({ success: false, msg: "User not found", ps: "How did this happen?" });
        }

        return res.status(200).json({ success: true, user: user[0] });

    } catch (e) {
        return next(e);
    }
})

const DEFAULT_IMAGE_URL = "/img/defaultUser.webp";

router.get("/profileImage/:id", async (req, res) => {
    const id = req.params.id;
    try {

        const user = await knex("users").where({id}).limit(1).select(["id", "profile_image_url"]);
        if (!user[0]) {
            return res.status(404).send();
        }

        res.set('Cache-Control', 'public, max-age=600');

        const url = user[0].profile_image_url || DEFAULT_IMAGE_URL;
        if (url.startsWith("http")) {
            return res.redirect(url);
        }

        const imagePath = path.join(paths.dist, url);
        if (fs.existsSync(imagePath)) {
            return res.sendFile(imagePath);
        } else {
            console.log(imagePath);
            
            return res.status(404).send();
        }

    } catch (e) {
        logger.error(e);
        return res.status(500).send();
    }
})

module.exports = router;
