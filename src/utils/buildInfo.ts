import Constants from 'expo-constants';

/** "1.0.3 (13) · abc1234" from app.json version / ios.buildNumber and the git SHA injected by app.config.js. */
export function getBuildStamp(): string {
    const cfg = (Constants.expoConfig ?? {}) as {
        version?: string;
        ios?: { buildNumber?: string };
        extra?: { gitSha?: string };
    };
    const version = cfg.version ?? '?';
    const build = cfg.ios?.buildNumber ? ` (${cfg.ios.buildNumber})` : '';
    const sha = cfg.extra?.gitSha ? ` · ${cfg.extra.gitSha}` : '';
    return `${version}${build}${sha}`;
}
