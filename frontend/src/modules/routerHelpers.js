/**
 * 
 * @param {import("vue-router")._RouterClassic} router 
 * @param {string} key 
 * @param {string} value 
 */
export default function modifyQueryParameter(router, key, value) {
    const q = { ...router.currentRoute.value.query }
    q[key] = value;
    router.push({ path: router.currentRoute.value.path, query: q });
}