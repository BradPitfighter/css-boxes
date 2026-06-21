const { Plugin, MarkdownRenderChild, MarkdownRenderer } = require("obsidian");

module.exports = class CssBoxes extends Plugin {
  async onload() {
    this.registerMarkdownCodeBlockProcessor("boxes", (source, el, ctx) => {
      const child = new MarkdownRenderChild(el);
      ctx.addChild(child);

      const lines = source.split("\n");
      const wrapper = el.createDiv({ cls: "boxes" });   // container

      // Optional first line of space-separated tokens:
      //   numbers ("1 2", "5.1 4.9") → column width ratios (fr tracks)
      //   a percentage ("60%")       → overall block width (floated / narrow boxes)
      //   .classNames (".card")      → classes added to the container
      const first  = (lines[0] ?? "").trim();
      const tokens = first.split(/\s+/);
      const isWidth = t => t.endsWith("%") && !isNaN(parseFloat(t)); // 60%    → width
      const isRatio = t => t !== "" && !isNaN(Number(t));            // 4, 5.1 → fr
      const isClass = t => /^\.[a-zA-Z][\w-]*$/.test(t);            // .card  → class

      if (first && tokens.every(t => isWidth(t) || isRatio(t) || isClass(t))) {
        lines.shift();
        const ratios  = tokens.filter(isRatio).map(n => n + "fr").join(" ");
        const classes = tokens.filter(isClass).map(c => c.slice(1));
        const width   = tokens.find(isWidth);

        if (classes.length) wrapper.addClasses(classes);
        if (ratios)         wrapper.style.setProperty("--tracks", ratios);
        if (width) {
          const block = el.closest(".block-language-boxes") ?? el;
          block.style.width = width;          // already "60%", applied as-is
          // default float for a %-width row-box if no direction was given
          if (!classes.includes("float-left") && !classes.includes("float-right"))
            wrapper.addClass("float-right");
        }
      }

      for (const part of lines.join("\n").split(/^===$/m)) {
        const box = wrapper.createDiv({ cls: "box" });
        MarkdownRenderer.render(this.app, part.trim(), box, ctx.sourcePath, child);
      }
    });
  }
};
