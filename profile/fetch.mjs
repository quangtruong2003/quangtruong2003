import { mkdir, readFile, writeFile } from 'node:fs/promises';

const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.log('No GITHUB_TOKEN. Keeping cached GitHub data or rendering labeled samples.');
  process.exit(0);
}

const { username } = JSON.parse(await readFile(new URL('config.json', import.meta.url)));
const query = `query Profile($login: String!, $cursor: String, $first: Boolean!) {
  user(login: $login) {
    followers @include(if: $first) { totalCount }
    contributionsCollection @include(if: $first) {
      totalCommitContributions totalPullRequestContributions totalIssueContributions
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount contributionLevel } }
      }
    }
    repositories(first: 50, after: $cursor, privacy: PUBLIC, ownerAffiliations: [OWNER]) {
      pageInfo { hasNextPage endCursor }
      nodes {
        isFork stargazerCount
        languages(first: 100, orderBy: {field: SIZE, direction: DESC}) {
          edges { size node { name } }
        }
      }
    }
  }
}`;

let cursor = null;
const data = { username, repos: 0, stars: 0, languages: {} };
do {
  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables: { login: username, cursor, first: !cursor } })
  });
  if (!response.ok) throw new Error(`GitHub returned HTTP ${response.status}`);
  const { data: result, errors } = await response.json();
  if (errors?.length) throw new Error(errors.map(e => e.message).join('\n'));
  const user = result.user;
  if (!cursor) {
    const c = user.contributionsCollection;
    data.followers = user.followers.totalCount;
    data.commits = c.totalCommitContributions;
    data.prs = c.totalPullRequestContributions;
    data.issues = c.totalIssueContributions;
    data.total = c.contributionCalendar.totalContributions;
    data.days = c.contributionCalendar.weeks.flatMap(week =>
      week.contributionDays.map(day => ({
        date: day.date,
        count: day.contributionCount,
        level: ['NONE', 'FIRST_QUARTILE', 'SECOND_QUARTILE', 'THIRD_QUARTILE', 'FOURTH_QUARTILE'].indexOf(day.contributionLevel)
      }))
    );
  }

  for (const repo of user.repositories.nodes) {
    data.repos++;
    data.stars += repo.stargazerCount;
    if (repo.isFork) continue;
    for (const { node, size } of repo.languages.edges) {
      data.languages[node.name] = (data.languages[node.name] ?? 0) + size;
    }
  }
  const page = user.repositories.pageInfo;
  cursor = page.hasNextPage ? page.endCursor : null;
} while (cursor);

await mkdir(new URL('data/', import.meta.url), { recursive: true });
await writeFile(new URL('data/github.json', import.meta.url), JSON.stringify(data, null, 2) + '\n');
console.log(`Fetched ${data.days.length} days and ${data.repos} public repositories for @${username}.`);
