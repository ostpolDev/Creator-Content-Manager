const router = require('express').Router();
const { knex } = require('../../modules/database');
const path = require('path');
const paths = require('../../modules/paths');
const fs = require('fs');
const { GetCachedNumber } = require('../../modules/numberCache');
const { licenseTypes, ParseLegalText, TriggerMassDownload } = require('../../modules/assetHelpers');
const { UnzipString } = require('../../modules/textHelpers');
const { ZipArchive } = require('archiver');
const { randomUUID } = require('crypto');
const logger = require('../../modules/logger');

const BATCH_TYPES = ["batch", "album"];
const TYPES = [...BATCH_TYPES, "single"]

router.get("/list", async (req, res, next) => {
    try {

        let start = Date.now();
        let search = req.query.q;
        let skip = req.query.skip || 0;
        let type = req.query.type;
        let id = req.query.id;
        let limit = req.query.limit || 50;

        if (Number.isNaN(skip) || skip < 0) {
            skip = 0;
        }
        if (Number.isNaN(limit) || limit < 0 || limit > 200) {
            limit = 50;
        }
        if (!TYPES.includes(type)) {
            type = null;
        }
        if (id) {
            limit = 1;
        }

        let batchesQuery = knex("batches").where({"batches.is_resource_batch": false})
            .innerJoin("users", "users.id", "=", "batches.added_by")
            .offset(skip).limit(limit).orderBy("created_at", "desc").select([
                "batches.id", "batches.name", "batches.type", "batches.asset_count", 
                "batches.created_at", "batches.artist", "batches.image_url",
                "users.id as author_id", "users.name as author_name", "users.username as author_username", 
                "users.display_name as author_display_name", "users.profile_image_url as author_image"
            ])

        if (id) {
            batchesQuery.where({"batches.id": id});
        }
        if (search) {
            batchesQuery.whereILike("batches.name", `%${search}%`);
        }
        if (type) {
            if (type != "single") {
                batchesQuery.where({"batches.type": type});
                if (!search) {
                    batchesQuery.where("batches.asset_count", ">", 1)
                }
            }
        } else if (!search) {
            batchesQuery.where("batches.asset_count", ">", 1);
        }

        batchesQuery.then((batches) => {
            return res.status(200).json({success: true, items: batches.map(x => ({
                ...x,
                is_author: x.author_id == req.user.id
            })), duration: Date.now() - start, reachedEnd: batches.length < limit});
        }).catch(e => {
            return next(e);
        })

    } catch (e) {
        return next(e);
    }
})

router.post("/cover", async (req, res, next) => {
    let batchId = req.body.batch;
    if (!batchId) {
        return res.status(400).json({success: false, msg: "Batch missing"});
    }

    if (!req.files || !req.files.cover) {
        return res.status(400).json({success: false, msg: "Cover image missing"});
    }

    if (Array.isArray(req.files.cover)) {
        return res.status(400).json({success: false, msg: "Too many files"});
    }

    let name = req.body.name;
    if (name && name.length >= 255) {
        name = null;
    }

    try {

        let batchCheck = await knex("batches").where({id: batchId}).limit(1).select(["id", "added_by"]);
        if (!batchCheck[0]) {
            return res.status(404).json({success: false, msg: "Batch not found"});
        }

        if (batchCheck[0].added_by != req.user.id && req.user.level != -1) {
            return res.status(403).json({success: false, msg: "Access denied"});
        }

        let fileName = `${batchCheck[0].id}.webp`;
        let targetFileDest = path.join(paths.covers, fileName);
        req.files.cover.mv(targetFileDest);

        await knex("batches").where({id: batchCheck[0].id}).limit(1).update({
            updated_at: new Date(),
            image_url: `/assets/batches/cover/${batchCheck[0].id}`,
            original_image_name: name || req.files.cover.name
        })

        return res.status(200).json({success: true});

    } catch (e) {
        return next(e);
    }
})

router.post("/cover/remove", async (req, res, next) => {
    let batchId = req.body.batch;
    if (!batchId) {
        return res.status(400).json({success: false, msg: "Batch required"});
    }

    try {

        let batch = await knex("batches").where({id: batchId}).limit(1).select(["id", "added_by"]);
        if (!batch[0]) {
            return res.status(404).json({success: false, msg: "Batch not found"});
        }

        if (batch[0].added_by != req.user.id && req.user.level != -1) {
            return res.status(403).json({success: false, msg: "Access denied"});
        }

        let coverPath = path.join(paths.covers, `${batch[0].id}.webp`);
        if (fs.existsSync(coverPath)) {
            fs.unlinkSync(coverPath);
        }

        await knex("batches").where({id: batch[0].id}).limit(1).update({
            updated_at: new Date(),
            image_url: null,
            original_image_name: null
        });

        return res.status(200).json({success: true})

    } catch (e) {
        return next(e);
    }
})

router.post("/edit/:id", async (req, res, next) => {
    let name = req.body.name;
    let type = req.body.type;

    if (!TYPES.includes(type)) {
        return res.status(400).json({success: false, msg: [
            {msg: "Invalid type", field: "type"}
        ]});
    }

    if (name && name.length > 255) {
        return res.status(400).json({success: false, msg: [
            {msg: "Name too long", field: "name"}
        ]});
    }

    try {

        let batch = await knex("batches").where({id: req.params.id}).limit(1).select(["id", "added_by"]);
        if (!batch[0]) {
            return next();
        }

        if (batch[0].added_by != req.user.id && req.user.level != -1) {
            return res.status(400).json({success: false, msg: "Access denied", redirect: "/"});
        }

        await knex("batches").where({id: batch[0].id}).limit(1).update({
            updated_at: new Date(),
            name: name || batch[0].id,
            type
        })

        return res.status(200).json({success: true, redirect: `/assets/batches/v/${batch[0].id}`});

    } catch (e) {
        return next(e);
    }
})

router.post("/delete", async (req, res, next) => {
    let batchId = req.body.batch;
    if (!batchId) {
        return res.status(400).json({success: false, msg: "Batch required"});
    }

    try {

        let batch = await knex("batches").where({id: batchId}).limit(1).select(["id", "added_by"]);
        if (!batch[0]) {
            return res.status(404).json({success: false, msg: "Batch not found"});
        }

        if (batch[0].added_by != req.user.id && req.user.level != -1) {
            return res.status(403).json({success: false, msg: "Access denied"});
        }

        let assets = await knex("assets").where({batch: batch[0].id}).select(["id", "path"]);
        assets.forEach(asset => {
            let assetPath = path.join(paths.uploads, asset.path);
            if (fs.existsSync(assetPath)) {
                fs.unlinkSync(assetPath);
            }
        })

        // Delete cover image
        let coverPath = path.join(paths.covers, `${batch.id}.webp`);
        if (fs.existsSync(coverPath)) {
            fs.unlinkSync(coverPath);
        }

        // Delete assets
        await knex("assets").where({batch: batch[0].id}).delete();

        // Delete comments
        await knex("comments").whereIn("target", [
            ...assets.map(x => `A-${x.id}`),
            `B-${batch[0].id}`
        ]).delete();

        // Delete batch
        await knex("batches").where({id: batch[0].id}).delete();

        return res.status(200).json({success: true});

    } catch (e) {
        return next(e);
    }
})

router.get("/all/:id", async (req, res, next) => {
    const id = req.params.id;
    try {

        const ids = (await knex("assets").where({batch: id}).select("id")).map(x => x.id);
        
        res.set('Cache-Control', 'public, max-age=512');
        return res.status(200).json({success: true, assets: ids});

    } catch (e) {
        return next(e);
    }
})

router.get("/cover/:id", (req, res, next) => {
    let safeId = paths.MakeSafe(req.params.id);
    let targetPath = path.join(paths.covers, `${safeId}.webp`);
    if (!fs.existsSync(targetPath)) {
        return res.status(404).send();
    }
    res.set('Cache-Control', 'public, max-age=30');
    return res.sendFile(targetPath);
})

router.get("/stats", async (req, res, next) => {
    try {
        let batchCount = await GetCachedNumber("batch_count", async () => {
            let newCount = await knex("batches").where("asset_count", ">", 1).count("id as CNT");
            return newCount[0].CNT;
        })
        return res.status(200).json({ success: true, count: batchCount });
    } catch (e) {
        return next(e);
    }
})

router.post("/rename", async (req, res, next) => {
    let batch = req.body.batch;
    let name = req.body.name;
    if (!batch) {
        return res.status(400).json({success: false, msg: "Batch not found"});
    }
    if (!name || name.length >= 255) {
        return res.status(400).json({success: false, msg: "Invalid name"});
    }
    try {
        let accessCheck = await knex("batches").where({id: batch, added_by: req.user.id}).limit(1).select("id");
        if (!accessCheck[0]) {
            return res.status(403).json({success: false, msg: "Access denied"});
        }

        let updated = await knex("batches").where({id: accessCheck[0].id}).limit(1).update({name, updated_at: new Date()}, "name");
        if (!updated[0]) {
            return res.status(500).json({success: false, msg: "Nothing changed"});
        }
        return res.status(200).json({success: true, name: updated[0].name});
    } catch (e) {
        return next(e);
    }
})

router.get("/fullinfo/:id", async (req, res, next) => {
    let batch = await knex("batches").where({id: req.params.id}).limit(1);

    if (!batch[0]) {
        return next();
    }

    let select = [
        "assets.id", "assets.name", "assets.added_by", "asset_infos.legal_information", "asset_infos.compression", "assets.tags", "asset_infos.license",
        "users.id as author_id", "users.username as author_username", "users.display_name as author_display_name", "users.profile_image_url as author_image",
        "asset_infos.legal_information", "asset_infos.rendered_description", "asset_infos.compression"
    ]

    let assetInBatch = await knex("assets").where({batch: batch[0].id})
    .innerJoin("users", "users.id", "=", "assets.added_by")
    .innerJoin("asset_infos", "asset_infos.id", "=", "assets.id")
    .limit(1).select(select)

    if (assetInBatch[0]) {
        if (assetInBatch[0].legal_information) {
            assetInBatch[0].legal_information = ParseLegalText(await UnzipString(assetInBatch[0].legal_information, assetInBatch[0].compression), assetInBatch[0]);
        }
        if (assetInBatch[0].rendered_description) {
            assetInBatch[0].rendered_description = await UnzipString(assetInBatch[0].rendered_description, assetInBatch[0].compression);
        }
    }

    let commentCount = await GetCachedNumber(`B:${batch[0].id}-comment_count`, async () => {
        let newCommentCount = await knex("comments").where({target: `B:${batch[0].id}`}).count("id as CNT");
        return newCommentCount[0].CNT;
    })

    return res.status(200).json({ success: true, batch: batch[0], asset: assetInBatch[0], isAuthor: assetInBatch[0].author_id == req.user.id, licenseTypes, commentCount, batchTypes: BATCH_TYPES });
})

router.get("/download/:id", async (req, res, next) => {
    let batchId = req.params.id;
    try {

        let batch = await knex("batches").where({id: batchId}).limit(1).select(["id", "name"]);
        if (!batch[0]) {
            return next();
        }

        let assets = await knex("assets").where({batch: batch[0].id}).select(["id", "path", "name", "extension"]);
        if (assets.length <= 0) {
            return next();
        }

        let outputPath = path.join(paths.tmp, `${randomUUID()}.zip`);
        let outputStream = fs.createWriteStream(outputPath);
        let archive = new ZipArchive({ zlib: { level: 9 } });

        outputStream.on("close", async () => {
            logger.info(`Created batch archive with ${archive.pointer()} bytes`);

            let assetIds = assets.map(x => x.id);
            await knex("asset_infos").whereIn("id", assetIds).increment("downloads", 1);
            await TriggerMassDownload(assetIds, req.user.id);

            res.setHeader('Content-disposition', 'attachment; filename=' + paths.MakeSafeFile(`${batch[0].name}.zip`));
            res.setHeader('Content-type', "application/zip");
            res.setHeader('Content-length', archive.pointer());

            let readStream = fs.createReadStream(outputPath);
            readStream.pipe(res).on("finish", () => {
                if (fs.existsSync(outputPath)) {
                    fs.unlinkSync(outputPath);
                }
            })

        })

        archive.on("error", (err) => {
            return next(err);
        })
        archive.pipe(outputStream);
        assets.forEach(asset => {
            let assetPath = path.join(paths.uploads, asset.path);
            if (fs.existsSync(assetPath)) {
                archive.file(assetPath, {name: paths.MakeSafeFile(asset.name + asset.extension)});
            }
        })
        archive.finalize();

    } catch (e) {
        return next(e);
    }
})

router.get("/info/:id", async (req, res, next) => {
    const id = req.params.id;

    try {

        const batch = await knex("batches").where({"batches.id": id}).limit(1)
            .innerJoin("users", "users.id", "=", "batches.added_by")
            .select([
                "batches.id", "batches.name", "batches.type", "batches.size", "batches.asset_count", "batches.created_at", "batches.updated_at",
                "users.id as author_id", "users.username as author_username", "users.display_name as author_display_name"
            ]);

        if (!batch[0]) {
            return res.status(404).json({ success: false, msg: "Batch not found" });
        }

        return res.status(200).json({ success: true, batch: batch[0] });

    } catch (e) {
        return next(e);
    }
})

module.exports = router;
