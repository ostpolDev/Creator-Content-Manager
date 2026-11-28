const CHANNEL_DESCRIPTION_KEYWORDS = {
    "TITLE": "The current title of the video.",
    "LEGAL": "The combined legal information of all of the assets used in the video.",
    "GAME_NAME": "The name of the game used in the video.",
    "GAME_SHORT": "Summarized information about the game used in the video.",
    "GAME_SOURCE": "A link to the game used in the video.",
    "EDITORS": "The names of the editors in the video.",
    "STARRING": "The names of the people starring in the video."
}

const VERSION = {
    MAJOR: 0,
    MINOR: 16,
    PATCH: 0,
    DETAIL: "Vue"
}

const VERSION_STRING = `${VERSION.MAJOR}.${VERSION.MINOR}.${VERSION.PATCH}${VERSION.DETAIL ? `-${VERSION.DETAIL}` : ''}`;

module.exports = { VERSION, CHANNEL_KEYWORDS: CHANNEL_DESCRIPTION_KEYWORDS, VERSION_STRING }
