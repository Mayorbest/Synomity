// Words and phrases that make a message urgent even if the student didn't tick "urgent".
// The Welfare Team can add to this list.
const URGENT_PATTERNS = [
  /\bkill (my ?self|me)\b/i,
  /\bsuicid/i,
  /\bend (my|it all|my life)\b/i,
  /\b(want|wanna|going) to die\b/i,
  /\bself[- ]?harm/i,
  /\bhurt(ing)? my ?self\b/i,
  /\bcut(ting)? my ?self\b/i,
  /\bno reason to live\b/i,
  /\boverdose\b/i,
  /\brap(e|ed)\b/i,
  /\bsexual(ly)? (assault|harass)/i,
  /\b(not|don'?t feel) safe\b/i,
  /\bbeat(en)? me\b/i,
  /\bthreaten(ed|ing)? (me|to)\b/i,
];

export function looksUrgent(text: string): boolean {
  return URGENT_PATTERNS.some((re) => re.test(text));
}
