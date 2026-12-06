# Shared design settings for Make Placid

This package keeps common colour choices consistent between Make Placid and websites built from it. It currently provides colour roles and palette files. Shared content, media and website-export features are planned for later releases.

## Colours with a purpose

A role names what a colour is for: page background, main text, secondary text, links or keyboard focus. A site supplies its colours for those roles, and its components use the same names. That makes it easier to change an appearance without choosing new colours separately for every element.

Standard links match the body text and are underlined. Ochre marks focus and warnings, moss indicates success, clay indicates errors and slate carries information. Pale colours are reserved for decoration. A filled control needs the matching text colour specified for that fill.

## The palette reference

The package includes exact copies of [Thinkinghaus palette v0.6](https://github.com/mxpf/thinkinghaus-palette/tree/7ac354fa15ac0798db84ed4291215d8a44f35947). The files are included here, so a website does not need to fetch them from GitHub while someone is visiting it.

The [technical reference](TECHNICAL.md) lists the colour values, role names and import paths, along with guidance for using them.
