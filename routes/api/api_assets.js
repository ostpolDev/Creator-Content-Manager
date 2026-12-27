const router = require('express').Router();
const { knex } = require('../../modules/database');
const { body, validationResult } = require('express-validator');
const assetHelpers = require('../../modules/assetHelpers');
const { randomUUID } = require('crypto');
const path = require('path');
const paths = require('../../modules/paths');
const logger = require('../../modules/logger');
const textHelpers = require('../../modules/textHelpers');
const marked = require('../../modules/marked');
const fs = require('fs');
const { HasAccessToAsset } = require('../../modules/validation');
const { GetCachedNumber } = require('../../modules/numberCache');

router.post("/add", [
    body("name", "Name cannot be longer than 512 characters").isLength({max: 512}),
    body("batchName", "Batch name cannot be longer than 255 characters").isLength({max: 255}),
    body("description", "Description cannot be longer than 2048 characters").isLength({max: 2048}),
    body("legal", "Legal information cannot be longer than 2048 characters").isLength({max: 2048}),
    body("assetType", "Asset type is required").notEmpty(),
    body("tags", "Tags cannot be longer than 512 characters").isLength({max: 512}),
    body("source", "Source cannot be longer than 512 characters").isLength({max: 512}),
    body("price", "Price is not a valid number").isFloat({min: 0}).optional(),
    body("licenseType", "A license is required").notEmpty()
], async (/**@type {import('express').Request} */ req, /**@type {import('express').Response} */ res,/**@type {import('express').NextFunction} */ next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({success: false, msg: errors.array().map(x => ({msg: x.msg, field: x.fields}))});
    }

    let name = req.body.name;
    let batchName = req.body.batchName;
    let description = req.body.description;
    let legalText = req.body.legal;
    let assetType = req.body.assetType;
    let tags = req.body.tags;
    let source = req.body.source;
    let price = req.body.price;
    let licenseType = req.body.licenseType;
    let support_youtube = req.body.support_youtube == "true";
    let support_twitch = req.body.support_twitch == "true";
    let nsfw = req.body.nsfw == "true";

    let channel = req.body.channel;
    if (channel && channel == "GLOBAL" && req.user.level != -1) {
        return res.status(401).json({success: false, msg: "Access denied"});
    }

    if (!req.files || !req.files.assets) {
        return res.status(400).json({success: false, msg: "Please select at least one file"});
    }

    if (req.files.length > 100) {
        return res.status(400).json({success: false, msg: "You can only upload up to 100 files at once"});
    }

    if (!Object.keys(assetHelpers.licenseTypes).includes(licenseType)) {
        return res.status(400).json({success: false, msg: "Invalid license"});
    }

    if (!assetHelpers.assetTypes.includes(assetType)) {
        return res.status(400).json({success: false, msg: "Invalid asset type"});
    }

    try {

        if (channel && channel != "GLOBAL" && req.user.level != -1) {
            let channelAccess = await knex("channel_members").where({channel, user: req.user.id}).limit(1);
            if (!channelAccess[0]) {
                return res.status(401).json({success: false, msg: "Access denied"});
            }
        }

        let proms = [];

        let batch = await knex("batches").insert({
            name: batchName || randomUUID(),
            added_by: req.user.id,
            asset_count: req.files.assets.length,
            is_resource_batch: typeof channel !== "undefined"
        }, "id");

        if (!batch[0]) {
            return res.status(500).json({success: false, msg: "Failed to create asset batch"});
        }

        let failed = 0;
        let size = 0;
        let count = 0;
        let firstAsset = undefined;

        if (!Array.isArray(req.files.assets)) {
            req.files.assets = [req.files.assets]
        }

        req.files.assets.forEach(asset => {
            count++;
            proms.push(new Promise(async (resolve, reject) => {
                try {
                    let uid = randomUUID();
                    let extension = path.extname(asset.name);
                    let destPath = path.join(paths.uploads, uid + extension);

                    let newAsset = await knex("assets").insert({
                        added_by: req.user.id,
                        name: req.files.assets.length == 1 ? name || textHelpers.capitalizeString(textHelpers.RemoveExtension(asset.name)) : textHelpers.capitalizeString(textHelpers.RemoveExtension(asset.name)),
                        type: assetType,
                        batch: batch[0].id,
                        tags,
                        path: uid + extension,
                        size: asset.size,
                        extension,
                        nsfw,
                        price,
                        resource_id: channel
                    }, "id");

                    if (!newAsset[0]) {
                        logger.error(`Failed to insert asset`);
                        failed++;
                        return resolve();
                    }

                    if (!firstAsset) {
                        firstAsset = newAsset[0].id;
                    }

                    let renderedDescription = await marked.markAndSanitize(description);
                    let shouldCompress = description && renderedDescription.length > 1000;

                    if (shouldCompress) {
                        description = textHelpers.CompressString(description, true, knex).text;
                        renderedDescription = textHelpers.CompressString(renderedDescription, true, knex).text;
                        if (legalText) {
                            legalText = textHelpers.CompressString(legalText, true, knex).text;
                        }
                    }

                    let newAssetInfo = await knex("asset_infos").insert({
                        id: newAsset[0].id,
                        description,
                        rendered_description: renderedDescription,
                        legal_information: legalText,
                        compression: shouldCompress ? "gzip": "none",
                        source,
                        license: licenseType,
                        mime: asset.mimetype,
                        videos: support_youtube,
                        streams: support_twitch,
                        original_name: asset.name
                    }, "id");

                    if (!newAssetInfo[0]) {
                        await knex("assets").where({id: newAsset[0].id}).limit(1).delete();
                        logger.error(`Failed to insert asset info`);
                        failed++;
                        return resolve();
                    }

                    await asset.mv(destPath);
                    size += asset.size;

                    return resolve();

                } catch (e) {
                    logger.error(e);
                    failed++;
                    return resolve();
                }
            }))
        })

        await Promise.all(proms);

        await knex("batches").where({id: batch[0].id}).limit(1).update({size, failed_assets: failed, asset_count: count});
        await knex("users").where({id: req.user.id}).limit(1).increment("asset_count", count)

        if (count == 1 && firstAsset) {
            return res.status(200).json({success: true, redirect: `/assets/v/${encodeURIComponent(firstAsset)}`});
        }

        return res.status(200).json({success: true, redirect: `/assets/batches/v/${encodeURIComponent(batch[0].id)}`});

    } catch (e) {
        return next(e);
    }
    
})

router.post("/edit", [
    body("name", "Name cannot be longer than 512 characters").isLength({max: 512}),
    body("description", "Description cannot be longer than 2048 characters").isLength({max: 2048}),
    body("legal", "Legal information cannot be longer than 2048 characters").isLength({max: 2048}),
    body("assetType", "Asset type is required").notEmpty(),
    body("tags", "Tags cannot be longer than 512 characters").isLength({max: 512}),
    body("source", "Source cannot be longer than 512 characters").isLength({max: 512}),
    body("price", "Price is not a valid number").isFloat({min: 0}).optional(),
    body("licenseType", "A license is required").notEmpty(),
    body("asset", "Asset is required").notEmpty()
], async (/**@type {import('express').Request} */ req, /**@type {import('express').Response} */ res,/**@type {import('express').NextFunction} */ next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({success: false, msg: errors.array().map(x => ({msg: x.msg, field: x.fields}))});
    }

    let assetId = req.body.asset;

    let name = req.body.name;
    let description = req.body.description;
    let legalText = req.body.legal;
    let assetType = req.body.assetType;
    let tags = req.body.tags;
    let source = req.body.source;
    let price = req.body.price;
    let licenseType = req.body.licenseType;
    let support_youtube = req.body.support_youtube == "true";
    let support_twitch = req.body.support_twitch == "true";
    let nsfw = req.body.nsfw == "true";

    try {

        let assetCheck = await knex("assets").where({id: assetId}).select(["id", "added_by"]).limit(1);
        if (!assetCheck[0]) {
            return res.status(404).json({success: false, msg: "Asset not found"});
        }

        if (assetCheck[0].added_by != req.user.id && req.user.level != -1) {
            return res.status(403).json({success: false, msg: "Access denied"});
        }

        let renderedDescription = await marked.markAndSanitize(description);
        let shouldCompress = description && renderedDescription.length > 1000;
        if (shouldCompress) {
            description = textHelpers.CompressString(description, true, knex).text;
            renderedDescription = textHelpers.CompressString(renderedDescription, true, knex).text;
            if (legalText) {
                legalText = textHelpers.CompressString(legalText, true, knex).text;
            }
        }

        await knex("assets").where({id: assetCheck[0].id}).limit(1).update({
            name,
            type: assetType,
            tags,
            nsfw,
            price,
            updated_at: new Date()
        });

        await knex("asset_infos").where({id: assetCheck[0].id}).limit(1).update({
            description,
            rendered_description: renderedDescription,
            legal_information: legalText || null,
            compression: shouldCompress ? "gzip" : "none",
            license: licenseType,
            source,
            videos: support_youtube,
            streams: support_twitch
        })

        return res.status(200).json({success: true, redirect: `/assets/v/${assetCheck[0].id}`})

    } catch (e) {
        return next(e);
    }

})

const ORDERS = {
    "1": "asc",
    "-1": "desc"
}

const SORTS = {
    "created_at": "assets.created_at",
    "name": "assets.name",
    "size": "assets.size",
    "type": "assets.type"
}

const ORDER_KEYS = Object.keys(ORDERS);
const SORT_KEYS = Object.keys(SORTS);
const PLAYLIST_MODES = ["exclusive", "optional"]

router.get("/list", async (req, res, next) => {
    try {
        let start = Date.now();
        let search = req.query.q;
        let skip = req.query.skip || 0;
        let type = req.query.type;
        let ref = req.query.ref;
        let id = req.query.id;
        let batch = req.query.batch;
        let checkID = req.query.checkId == "true";
        let resource = req.query.resource;
        let reference = req.query.reference;
        let user = req.query.user;
        let playlist = req.query.playlist;
        let playlistMode = req.query.playlistMode;
        let referenceException = req.query.referenceException;
        let video = req.query.video;
        let mode = req.query.mode || "exclude";

        let sort = req.query.sort;
        let order = req.query.order;

        if (!SORT_KEYS.includes(sort)) {
            sort = SORT_KEYS[0];
        }
        if (!ORDER_KEYS.includes(order)) {
            order = ORDER_KEYS[1];
        }

        const sort_by = SORTS[sort];
        const order_dir = ORDERS[order];

        if (Number.isNaN(skip) || skip < 0) {
            skip = 0;
        }
        let limit = req.query.limit || 50;
        if (Number.isNaN(limit) || limit < 0 || limit > 200) {
            limit = 50;
        }
        if (type && !assetHelpers.assetTypes.includes(type)) {
            type = null;
        }
        if (typeof ref !== "undefined" && Number.isNaN(ref)) {
            ref = undefined;
        }
        if (id) {
            limit = 1;
        }

        let assetQuery;
        let select = [
            "assets.id", "assets.name", "assets.type", "assets.tags", "assets.created_at",
            "users.id as author_id", "users.name as author_name", "users.username as author_username", "users.display_name as author_display_name", "users.profile_image_url as author_image",
            "asset_likes.created_at as like_creation"
        ]

        if (resource) {
            select.push("assets.resource_id");
        }

        if (reference) {
            assetQuery = knex("asset_references").where({asset_a: reference})
                .innerJoin("assets", "assets.id", "=", "asset_references.asset_b")
                .innerJoin("users", "users.id", "=", "assets.added_by")
                .leftOuterJoin("asset_likes", (f) => {
                    f.on("asset_likes.asset", "=", "assets.id")
                    .andOn("asset_likes.user", "=", req.user.id)
                })
                .offset(skip).limit(limit).select(select);
        } else if (referenceException) {
            assetQuery = knex("assets")
                .innerJoin("users", "users.id", "=", "assets.added_by")
                .leftOuterJoin("asset_likes", (f) => {
                    f.on("asset_likes.asset", "=", "assets.id")
                    .andOn("asset_likes.user", "=", req.user.id)
                })
                .offset(skip).limit(limit).select([
                    ...select, 
                    knex.raw(
                        `EXISTS (
                            SELECT 1 FROM asset_references
                            WHERE asset_references.asset_b = assets.id
                            AND asset_references.asset_a = ?
                        ) AS is_referenced`, [referenceException]
                    )
                ]);
        } else if (type && type == "fav" && typeof ref != "undefined") {
            // TODO: check if likes are public
            assetQuery = knex("asset_likes").where({"asset_likes.user": ref})
                .innerJoin("assets", "assets.id", "=", "asset_likes.asset")
                .innerJoin("users", "users.id", "=", "assets.added_by")
                .offset(skip).limit(limit).select(select)
        } else if (user) {
            assetQuery = knex("assets").where({"assets.added_by": user})
                .innerJoin("users", "users.id", "=", "assets.added_by")
                .leftOuterJoin("asset_likes", (f) => {
                    f.on("asset_likes.asset", "=", "assets.id")
                    .andOn("asset_likes.user", "=", req.user.id)
                })
                .offset(skip).limit(limit).select(select)
        } else if (playlist) {
            if (!PLAYLIST_MODES.includes(playlistMode)) {
                playlistMode = PLAYLIST_MODES[0];
            }

            select.push("asset_likes.asset as like_id");
            switch (playlistMode) {
                case "exclusive":
                    assetQuery = knex("playlist_assets").where({"playlist_assets.playlist_id": playlist})
                        .innerJoin("assets", "assets.id", "=", "playlist_assets.asset_id")
                        .innerJoin("users", "users.id", "=", "assets.added_by")
                        .leftOuterJoin("asset_likes", (f) => {
                            f.on("asset_likes.asset", "=", "assets.id")
                            .andOn("asset_likes.user", "=", req.user.id)
                        })
                        .offset(skip).limit(limit).select(select);
                    break;
                case "optional":
                    assetQuery = knex("assets")
                        .innerJoin("users", "users.id", "=", "assets.added_by")
                        .leftOuterJoin("asset_likes", (f) => {
                            f.on("asset_likes.asset", "=", "assets.id")
                            .andOn("asset_likes.user", "=", req.user.id)
                        })
                        .leftOuterJoin("playlist_assets", "playlist_assets.asset_id", "=", "assets.id")
                        .offset(skip).limit(limit).select([...select, "playlist_assets.asset_id as playlist_asset_id"]);
                    break;
                default:
                    return res.status(400).json({ success: false, msg: "Invalid playlist mode", modes: PLAYLIST_MODES, playlistMode });
            }
        } else if (video) {
            select.push("asset_likes.asset as like_id");
            if (mode == "include") {
                assetQuery = knex("assets")
                    .innerJoin("users", "users.id", "=", "assets.added_by")
                    .leftOuterJoin("asset_likes", (f) => {
                        f.on("asset_likes.asset", "=", "assets.id")
                        .andOn("asset_likes.user", "=", req.user.id)
                    })
                    .offset(skip).limit(limit).select(...select, 
                        knex.raw("EXISTS (SELECT 1 FROM video_assets WHERE video_assets.video = ? AND video_assets.asset = assets.id) AS exists_in_video", video)
                    );
            } else {
                assetQuery = knex("video_assets").where({video})
                    .innerJoin("assets", "assets.id", "=", "video_assets.asset")
                    .innerJoin("users", "users.id", "=", "assets.added_by")
                    .leftOuterJoin("asset_likes", (f) => {
                        f.on("asset_likes.asset", "=", "assets.id")
                        .andOn("asset_likes.user", "=", req.user.id)
                    })
                    .offset(skip).limit(limit).select(select);
            }
        } else {
            select.push("asset_likes.asset as like_id");
            assetQuery = knex("assets")
                .innerJoin("users", "users.id", "=", "assets.added_by")
                .leftOuterJoin("asset_likes", (f) => {
                    f.on("asset_likes.asset", "=", "assets.id")
                    .andOn("asset_likes.user", "=", req.user.id)
                })
                .offset(skip).limit(limit).select(select);
        }

        if (reference) {
            resource = "PUBLIC";
        }

        if (!resource) {
            assetQuery.whereNull("assets.resource_id");
        } else {
            if (resource == "PUBLIC") {
                assetQuery.where((f) => {
                    f.where({"resource_id": "GLOBAL"}).orWhereNull("assets.resource_id")
                })
            } else {
                assetQuery.where({"resource_id": resource});
            }
        }

        if (id) {
            assetQuery.where({"assets.id": id})
        }
        if (batch) {
            assetQuery.where({"assets.batch": batch})
        }

        if (search) {
            assetQuery.whereILike("assets.name", `%${search}%`)
                .orWhereILike("assets.tags", `%${search}%`)
                .orderBy("assets.name", "asc")
            if (checkID) {
                assetQuery.orWhereILike("assets.id", `%${search}%`)
            }
        } else {
            assetQuery.orderBy(sort_by, order_dir)
        }

        if (type) {
            if (type == "user" && typeof ref !== "undefined") {
                assetQuery.where({"users.id": ref})
            } else if (type != "fav") {
                assetQuery.where({"assets.type": type});
            }
        }

        assetQuery.then((assets) => {         
            return res.status(200).json({success: true, items: assets.map(x => ({
                ...x,
                liked: type == "fav" || x.like_id != null,
                is_author: x.author_id == req.user.id,
                isInPlaylist: playlistMode !== "optional" ? null : x.playlist_asset_id != null,
            })), duration: Date.now() - start, reachedEnd: assets.length < limit, sort, order});
        }).catch((err) => {
            return next(err);
        })


    } catch (e) {
        return next(e);
    }
})

router.get("/info/:id", async (req, res, next) => {
    try {

        let type = req.query.type || "none";
        let author = req.query.author == "true";

        let selects = [
            "assets.id", "assets.name", "assets.type", "assets.tags", "assets.created_at", "assets.extension",
            "batches.name as batch_name", "batches.id as batch_id", "batches.type as batch_type", "batches.image_url as batch_image_url", "batches.artist as batch_artist"
        ];

        if (type == "none") {
            let asset = knex("assets").where({"assets.id": req.params.id})
            .innerJoin("batches", "batches.id", "=", "assets.batch")
            .limit(1);

            if (author) {
                selects.push("users.id as author_id", "users.username as author_username", "users.display_name as author_display_name");
                asset.innerJoin("users", "users.id", "=", "assets.added_by")
            }

            asset.select(selects);

            asset.then((assets) => {
                if (!assets[0]) {
                    return next();
                }
        
                return res.status(200).json({success: true, asset: assets[0]});
            })
    
        } else if (type == "content") {
            let asset = await knex("assets").where({"assets.id": req.params.id, "assets.type": "text"})
                .innerJoin("asset_infos", "asset_infos.id", "=", "assets.id").select(["assets.id", "assets.path", "asset_infos.mime", "assets.extension", "assets.name", "assets.type"]);
            if (!asset[0]) {
                return next();
            }

            if (!asset[0].mime.startsWith("text/") && asset[0].extension != ".md") {
                return res.status(200).json({success: false, type: "embed", msg: "File needs to be embedded", asset: { id: asset[0].id, name: asset[0].name, type: asset[0].type }});
            }

            let filePath = path.join(paths.uploads, asset[0].path);
            if (!fs.existsSync(filePath)) {
                return next();
            }

            let content = fs.readFileSync(filePath, "utf-8");
            content = asset[0].extension == ".md" ? await marked.markAndSanitize(content) : marked.sanitizeFull(content);
            return res.status(200).json({success: true, content, asset: { id: asset[0].id, name: asset[0].name, type: asset[0].type }});
        }


    } catch (e) {
        return next(e);
    }
})

router.post("/like", async (req, res, next) => {
    let assetId = req.body.asset;
    if (!assetId) {
        return res.status(400).json({success: false, msg: "Asset required"});
    }
    try {
        let assetCheck = await knex("assets").where({id: assetId}).select("id").limit(1);
        if (!assetCheck[0]) {
            return next();
        }

        let isLiked = false;

        let isLikedCheck = await knex("asset_likes").where({user: req.user.id, asset: assetId}).limit(1);
        if (!isLikedCheck[0]) { // Like the asset
            await knex("asset_likes").insert({asset: assetId, user: req.user.id});
            await knex("asset_infos").where({id: assetId}).increment("favorites", 1);
            await knex("users").where({id: req.user.id}).increment("favorite_count", 1);
            isLiked = true;
        } else { // Un-like the asset
            await knex("asset_likes").where({asset: assetId, user: req.user.id}).delete();
            await knex("asset_infos").where({id: assetId}).decrement("favorites", 1);
            await knex("users").where({id: req.user.id}).decrement("favorite_count", 1);
        }

        return res.status(200).json({success: true, isLiked});
    } catch (e) {
        return next(e);
    }
})

router.get("/isLiked/:id", async (req, res, next) => {
    let assetId = req.params.id;
    if (!assetId) {
        return res.status(400).json({success: false, msg: "Asset required"});
    }
    try {
        let assetCheck = await knex("assets").where({id: assetId}).select("id").limit(1);
        if (!assetCheck[0]) {
            return next();
        }

        let isLikedCheck = await knex("asset_likes").where({user: req.user.id, asset: assetId}).limit(1);
        return res.status(200).json({success: true, isLiked: isLikedCheck[0] != undefined, when: isLikedCheck[0] ? isLikedCheck[0].created_at : null});
    } catch (e) {
        return next(e);
    }
})

router.post("/delete", async (req, res, next) => {
    let assetId = req.body.asset;
    if (!assetId) {
        return res.status(400).json({success: false, msg: "Asset required"});
    }

    try {

        // Check asset ownership
        let query = {id: assetId};
        if (req.user.level !== -1) {
            query["added_by"] = req.user.id;
        }
        let asset = await knex("assets").where(query).limit(1);
        if (!asset[0]) {
            return res.status(404).json({success: false, msg: "Asset not found"});
        }

        let batchId = asset[0].batch;

        // Delete asset and file
        let assetPath = path.join(paths.uploads, asset[0].path);
        if (fs.existsSync(assetPath)) {
            fs.unlinkSync(assetPath);
        }

        await knex("assets").where({id: assetId}).delete();

        // Delete asset comments
        await knex("comments").where({target: `A-${assetId}`}).delete();

        // Update asset batch asset count
        let batchUpdate = await knex("batches").where({id: batchId}).decrement("asset_count", 1).returning(["id", "asset_count"]);
        if (batchUpdate[0].asset_count <= 0) {
            // Delete empty batch
            await knex("batches").where({id: batchId}).delete();

            // TODO: Delete batch album cover

            // Delete batch comments
            await knex("comments").where({target: `B-${batchId}`}).delete();

            return res.status(200).json({success: true, hasBatch: false});
        }

        return res.status(200).json({success: true, hasBatch: true});
        

    } catch (e) {
        return next(e);
    }
})

router.post("/rename", async (req, res, next) => {
    let asset = req.body.asset;
    let name = req.body.name;
    if (!asset) {
        return res.status(400).json({success: false, msg: "Asset not found"});
    }
    if (!name || name.length >= 255) {
        return res.status(400).json({success: false, msg: "Invalid name"});
    }
    try {
        let hasAccess = await HasAccessToAsset(req.user, asset);
        if (!hasAccess) {
            return res.status(403).json({success: false, msg: "Access denied"});
        }
        let updated = await knex("assets").where({id: hasAccess.id}).limit(1).update({name, updated_at: new Date()}, "name");
        if (!updated[0]) {
            return res.status(500).json({success: false, msg: "Nothing changed"});
        }
        return res.status(200).json({success: true, name: updated[0].name});
    } catch (e) {
        return next(e);
    }
})

const MODIFY_MODES = ["add", "remove"];

router.post("/modifyReference", async (req, res, next) => {
    let fromAssetId = req.body.fromAsset;
    let mode = req.body.mode;
    let toAssetId = req.body.toAsset;

    if (!fromAssetId || !toAssetId) {
        return res.status(400).json({success: false, msg: "Assets required"});
    }

    if (!MODIFY_MODES.includes(mode)) {
        return res.status(400).json({success: false, msg: "Invalid modification mode"});
    }

    try {

        // Access check
        let asset = await knex("assets").where({id: fromAssetId}).limit(1).select(["id", "added_by"]);
        if (!asset[0]) {
            return res.status(404).json({success: false, msg: "Asset not found"});
        }

        if (req.user.level != -1 && asset[0].added_by != req.user.id) {
            return res.status(404).json({success: false, msg: "Channel not found"});
        }

        // Existing check
        let existingItem = await knex("asset_references").where({asset_a: asset[0].id, asset_b: toAssetId}).limit(1);
        if (!existingItem[0] && mode == "remove" || existingItem[0] && mode == "add") {
            return res.status(200).json({success: true});
        }

        if (!existingItem[0] && mode == "add") {
            await knex("asset_references").insert({asset_a: asset[0].id, asset_b: toAssetId});
        } else if (existingItem[0] && mode == "remove") {
            await knex("asset_references").where({asset_a: asset[0].id, asset_b: toAssetId}).delete();
        }

        return res.status(200).json({success: true});

    } catch (e) {
        return next(e);
    }
})

router.get("/stats", async (req, res, next) => {
    try {

        let assetCount = await GetCachedNumber("asset_count", async () => {
            let newCount = await knex("assets").count("id as CNT");
            return newCount[0].CNT;
        })

        let totalSize = await GetCachedNumber("asset_size", async () => {
            let total = await knex("assets").sum("size");
            return Number.parseInt(total[0].sum || "0");
        })

        return res.status(200).json({ success: true, count: assetCount, size: totalSize });
    } catch (e) {
        return next(e);
    }
})

router.get("/fileTypes", (req, res) => {
    return res.status(200).json({ success: true, types: assetHelpers.fileTypes, licenseTypes: assetHelpers.licenseTypes, assetTypes: assetHelpers.assetTypeDescriptors });
})

router.get("/fullinfo/:id", async (req, res, next) => {
    try {

        let asset = await knex("assets").where({"assets.id": req.params.id})
            .innerJoin("asset_infos", "asset_infos.id", "=", "assets.id")
            .innerJoin("users", "users.id", "=", "assets.added_by")
            .innerJoin("batches", "batches.id", "=", "assets.batch")
            .limit(1)
            .select([
                "assets.*",
                "asset_infos.*",
                "users.id as author_id", "users.username as author_username", "users.display_name as author_display_name", "users.profile_image_url as author_image_url",
                "batches.name as batch_name"
            ]);
        if (!asset[0]) {
            return next();
        }
        

        asset[0].description = textHelpers.UnzipString(asset[0].description, asset[0].compression);
        asset[0].rendered_description = textHelpers.UnzipString(asset[0].rendered_description, asset[0].compression);
        asset[0].legal_information = assetHelpers.ParseLegalText(textHelpers.UnzipString(asset[0].legal_information, asset[0].compression), asset[0]);
        
        let channel;
        if (asset[0].resource_id && asset[0].resource_id != "GLOBAL") {
            let channelCheck = await knex("channels").where({id: asset[0].resource_id}).limit(1).select(["name", "id"]);
            if (channelCheck[0]) {
                channel = channelCheck[0];
            }
        }

        let commentCount = await GetCachedNumber(`A:${asset[0].id}-comment_count`, async () => {
            let newCount = await knex("comments").where({target: `A:${asset[0].id}`}).count("id as CNT");
            return newCount[0].CNT;
        })

        const channels = await knex("channel_members").where({user: req.user.id})
            .innerJoin("channels", "channels.id", "=", "channel_members.channel")
            .select(["channels.id", "channels.name"])

        const downloadCount = await knex("downloads").where({asset: asset[0].id, user: req.user.id}).select(["count", "updated_at"]).limit(1);

        const videoCount = await GetCachedNumber(`A:${asset[0].id}-video_count-${req.user.id}`, async () => {
            const videoCount = await knex("video_assets")
                .innerJoin("videos", "videos.id", "=", "video_assets.video")
                .whereIn("videos.channel", channels.map(x => x.id)).andWhere("video_assets.asset", "=", asset[0].id).count("videos.id as CNT");
            
            return videoCount[0].CNT;
        })

        const playlistCount = await GetCachedNumber(`A:${asset[0].id}-playlist_count-${req.user.id}`, async () => {
            const playlistcount = await knex("playlist_assets").where({"playlist_assets.asset_id": asset[0].id})
                .andWhere({"playlist_users.user_id": req.user.id})
                .innerJoin("playlist_users", "playlist_users.id", "=", "playlist_assets.playlist_id")
                .count("playlist_assets.asset_id as CNT");

            return playlistcount[0].CNT;
        })

        const referenceCount = await GetCachedNumber(`A:${asset[0].id}-reference-count`, async () => {
            const referenceCount = await knex("asset_references").where({"asset_a": asset[0].id}).count("asset_a as CNT");
            return referenceCount[0].CNT;
        })


        // TODO: Maybe cache?
        const noteCount = await knex("asset_notes").where({"asset_notes.asset_id": asset[0].id, "notes.author": req.user.id})
            .innerJoin("notes", "notes.id", "=", "asset_notes.note_id")
            .count("notes.id as CNT");

        return res.status(200).json({
            success: true,
            asset: asset[0],
            isAuthor: asset[0].added_by == req.user.id,
            licenseTypes: assetHelpers.licenseTypes,
            channel: channel ? channel : asset[0].resource_id == "GLOBAL" ? "GLOBAL" : null,
            channels,
            numbers: {
                commentCount,
                downloadCount: downloadCount[0] ? downloadCount[0].count : -1,
                lastDownload: downloadCount[0] ? downloadCount[0].updated_at : -1,
                videoCount,
                noteCount: noteCount[0].CNT,
                playlistCount,
                referenceCount
            },
            assetTypes: assetHelpers.assetTypeDescriptors
        })

    } catch (e) {
        return next(e);
    }
})

router.get("/get/:id", async (req, res, next) => {
    try {

        let asset = await knex("assets").where({id: req.params.id}).limit(1).select(["id", "path"]);
        if (!asset[0]) {
            return next();
        }

        let assetFilePath = path.join(paths.uploads, asset[0].path);
        if (!fs.existsSync(assetFilePath)) {
            return next();
        }

        return res.sendFile(assetFilePath);

    } catch (e) {
        return next(e);
    }
})

router.get("/download/:id", async (req, res, next) => {
    try {

        let asset = await knex("assets")
            .innerJoin("asset_infos", "asset_infos.id", "=", "assets.id")
            .where({"assets.id": req.params.id}).limit(1)
            .select(["assets.id", "assets.path", "assets.size", "assets.extension", "asset_infos.mime", "assets.name"]);
        if (!asset[0]) {
            return next();
        }

        let assetFilePath = path.join(paths.uploads, asset[0].path);
        if (!fs.existsSync(assetFilePath)) {
            return next();
        }

        await knex("asset_infos").where({id: asset[0].id}).limit(1).increment("downloads", 1);

        await assetHelpers.TriggerDownload(asset[0].id, req.user.id);

        res.setHeader('Content-disposition', 'attachment; filename=' + textHelpers.FormatFileName(asset[0].name + asset[0].extension));
        res.setHeader('Content-type', asset[0].mime);
        res.setHeader('Content-length', asset[0].size);

        let stream = fs.createReadStream(assetFilePath);
        stream.pipe(res);


    } catch (e) {
        return next(e);
    }
})

router.use("/playlists", require('./api_playlists.js'));

module.exports = router;
