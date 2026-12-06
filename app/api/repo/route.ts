import { NextRequest, NextResponse } from 'next/server';
import type { RepoData } from '@/lib/types';

function parseGitHubRepo(input: string): { owner: string; repo: string } | null {
  const trimmed = input.trim().replace(/\.git$/, '').replace(/\/+$/, '');
  if (!trimmed) return null;

  // Match github.com/owner/repo
  const urlMatch = trimmed.match(/github\.com\/([^/\s]+)\/([^/\s]+)/i);
  if (urlMatch) {
    return { owner: urlMatch[1], repo: urlMatch[2] };
  }

  // Match owner/repo
  const shortMatch = trimmed.match(/^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/);
  if (shortMatch) {
    return { owner: shortMatch[1], repo: shortMatch[2] };
  }

  return null;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const repoUrl = typeof body?.repoUrl === 'string' ? body.repoUrl : '';
    const parsed = parseGitHubRepo(repoUrl);

    if (!parsed) {
      return NextResponse.json(
        { error: 'Please enter a valid GitHub repository URL (e.g., https://github.com/owner/repo).' },
        { status: 400 }
      );
    }

    const { owner, repo } = parsed;
    const headers: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'RepoReel-Studio',
    };

    const repoRes = await fetch(`https://api.github.com/repos/${owner}/${repo}`, {
      headers,
      next: { revalidate: 300 },
    });

    if (repoRes.status === 404) {
      return NextResponse.json(
        { error: `Repository "${owner}/${repo}" was not found on GitHub or is private.` },
        { status: 404 }
      );
    }

    if (!repoRes.ok) {
      const detail = await repoRes.text();
      return NextResponse.json(
        { error: `GitHub API returned ${repoRes.status}: ${detail.slice(0, 200)}` },
        { status: repoRes.status }
      );
    }

    const repoJson = await repoRes.json();

    // Fetch README raw text
    let readmeText = '';
    try {
      const readmeRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/readme`, {
        headers: {
          ...headers,
          Accept: 'application/vnd.github.raw+json',
        },
        next: { revalidate: 300 },
      });
      if (readmeRes.ok) {
        readmeText = await readmeRes.text();
      } else {
        const branch = repoJson.default_branch || 'main';
        const fallbackRes = await fetch(
          `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/README.md`,
          { headers: { 'User-Agent': 'RepoReel-Studio' } }
        );
        if (fallbackRes.ok) {
          readmeText = await fallbackRes.text();
        }
      }
    } catch {
      // Ignore README fetch error, proceed with metadata
    }

    // Fetch top-level directory files for real stack grounding
    let topFiles: string[] = [];
    try {
      const contentsRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/contents`, {
        headers,
        next: { revalidate: 300 },
      });
      if (contentsRes.ok) {
        const contentsJson = await contentsRes.json();
        if (Array.isArray(contentsJson)) {
          topFiles = contentsJson
            .slice(0, 20)
            .map((item: { name?: string }) => item.name || '')
            .filter(Boolean);
        }
      }
    } catch {
      // Ignore contents error
    }

    const licenseName: string | null = repoJson.license?.spdx_id || repoJson.license?.name || null;
    const isOpenSource = Boolean(
      !repoJson.private &&
        (licenseName ||
          repoJson.visibility === 'public' ||
          /open[- ]source|mit|apache|gpl|free/i.test(readmeText.slice(0, 1500)))
    );

    const data: RepoData = {
      owner: repoJson.owner?.login || owner,
      name: repoJson.name || repo,
      fullName: repoJson.full_name || `${owner}/${repo}`,
      htmlUrl: repoJson.html_url || `https://github.com/${owner}/${repo}`,
      homepage: repoJson.homepage || null,
      description: repoJson.description || 'Open-source repository on GitHub',
      stars: typeof repoJson.stargazers_count === 'number' ? repoJson.stargazers_count : 0,
      forks: typeof repoJson.forks_count === 'number' ? repoJson.forks_count : 0,
      openIssues: typeof repoJson.open_issues_count === 'number' ? repoJson.open_issues_count : 0,
      language: repoJson.language || null,
      licenseName,
      isOpenSource,
      topics: Array.isArray(repoJson.topics) ? repoJson.topics.slice(0, 8) : [],
      defaultBranch: repoJson.default_branch || 'main',
      topFiles,
      readmeExcerpt: readmeText.slice(0, 10000),
      fetchedAt: new Date().toISOString(),
    };

    return NextResponse.json({ repoData: data });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to fetch repository data.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
