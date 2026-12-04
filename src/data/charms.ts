// Little glyphs that follow headings in place of a single repeated flower.
export const charms = ['𑣲', '𝄞', '𐔌՞. .՞𐦯', '⋆🐾°', 'ฅᨐฅ'];

// Same text always gets the same charm, so a page doesn't reshuffle between builds.
export const charmFor = (text: string) => {
    let h = 0;
    for (const ch of text) h = (h * 31 + ch.codePointAt(0)!) >>> 0;
    return charms[h % charms.length];
};
