// What kinds of lines count as my own words. A post is a post wherever I wrote it: Threads, LinkedIn, Mastodon or a blog as well as the
// three that are named in the lists.
//
// Phone-only.

const A_POST = / post$/u;
/** A list of kinds where "X post" stands for a post anywhere. */
export function kindsIn(list: string[]): string[] {
  const posts = list.includes('X post');
  const [has, at] = [list.includes.bind(list), list.indexOf.bind(list)];
  if (posts) {
    list.includes = (kind) => has(kind) || A_POST.test(kind);
    list.indexOf = (kind) => { const its = at(kind); return its < 0 && A_POST.test(kind) ? at('X post') : its; };
  }
  return list;
}
/** The same as a set. */
export function kindsOf(list: Iterable<string>): Set<string> {
  const its = new Set(list);
  const has = its.has.bind(its);
  if (has('X post')) its.has = (kind) => has(kind) || A_POST.test(kind);
  return its;
}
