// Serves the prebuilt ORBIT PWA from Sites assets.
export default {
  async fetch(request, env) {
    return env.ASSETS.fetch(request)
  },
}
