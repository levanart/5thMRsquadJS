import fetch from 'node-fetch';

async function getSteamId64(steamApi, content) {
  const input = String(content ?? '').trim();
  if (/^\d{17}$/.test(input)) return input;
  let url;
  try {
    url = new URL(input);
  } catch {
    return false;
  }
  if (
    !['https:', 'http:'].includes(url.protocol) ||
    !['steamcommunity.com', 'www.steamcommunity.com'].includes(url.hostname)
  )
    return false;
  const match = url.pathname.match(/^\/(profiles|id)\/([^/]+)\/?$/);
  if (!match) return false;
  if (match[1] === 'profiles')
    return /^\d{17}$/.test(match[2]) ? match[2] : false;
  if (!steamApi) return false;

  if (match[1] === 'id') {
    try {
      const apiUrl = new URL(
        'https://api.steampowered.com/ISteamUser/ResolveVanityURL/v0001/',
      );
      apiUrl.search = new URLSearchParams({
        key: steamApi,
        vanityurl: decodeURIComponent(match[2]),
      });
      const responseSteam = await fetch(apiUrl, {
        signal: AbortSignal.timeout(8000),
      });
      if (!responseSteam.ok) return false;
      const dataSteam = await responseSteam.json();
      if (
        dataSteam.response?.success === 1 &&
        /^\d{17}$/.test(dataSteam.response.steamid)
      ) {
        return dataSteam.response.steamid;
      }
    } catch (error) {
      return false;
    }
  }

  return false;
}

export default getSteamId64;
