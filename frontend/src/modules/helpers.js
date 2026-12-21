import { toRaw } from "vue";

export function bytesToSize(bytes) {
    if (!bytes) {
        return "--"
    }
    var sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    if (bytes == 0) return '0 Byte';
    var i = parseInt(Math.floor(Math.log(bytes) / Math.log(1024)));
    return Math.round(bytes / Math.pow(1024, i), 2) + ' ' + sizes[i];
}

export function toURL(path) {
    if (path.startsWith("/")) {
        path = path.substring(1);
    }
    return `${import.meta.env.VITE_API_URL}${path}`;
}

export function toParams(obj) {
    return new URLSearchParams(Object.fromEntries(
        Object.entries(obj).map(([key, value]) => [key, String(value)])
    ));
}

export function openPlaylistModal(asset_id, type) {
    if (!type || type == "asset") {
        window?.$emitter?.emit('asset_playlist_dialogue', asset_id);
    } else if (type == 'batch') {
        window?.$emitter?.emit('batch_playlist_dialogue', asset_id);
    } else {
        console.error(`Invalid playlist asset type: ${type}`);
    }
}

export function closePlaylistModal() {
    window?.$emitter?.emit('asset_playlist_dialogue_close');
}

export function openPreviewModal(asset_id, asset_type) {
    window?.$emitter?.emit('asset_preview_dialogue', { id: asset_id, type: asset_type });
}

export function closePreviewModal() {
    window?.$emitter?.emit('close_asset_preview_dialogue');
}

export function iconFromAssetType(type) {
    switch (type) {
        case "music":
        case "soundEffect":
            return "play_arrow";
        case "text":
            return "description";
        case "image":
            return "image";
        case "video":
            return "video_cam";
    
        default:
            return "error";
    }
}

export function formatTime(time) {
    if (!time) {
        return "00:00";
    }
    let date = undefined;
    if (time < 3600) {
        date = new Date(time * 1000).toISOString().substring(14, 19);
    } else {
        date = new Date(time * 1000).toISOString().substring(11, 16);
    }
    return date;
}

export function titleCase(str) {
   var splitStr = str.toLowerCase().split(' ');
   for (var i = 0; i < splitStr.length; i++) {
       splitStr[i] = splitStr[i].charAt(0).toUpperCase() + splitStr[i].substring(1);     
   }
   return splitStr.join(' '); 
}

export function cloneData(data) {
    return structuredClone(toRaw(data));
}

