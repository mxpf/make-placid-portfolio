# Make Placid

A website template for designers and creative studios to show their work.

Make Placid gives each project room for a short explanation, images, motion and close-up views. You choose the projects, their order and how much to say. The layout keeps the description alongside the work on a larger screen and brings everything into one column on a phone.

**[Explore the demo](https://maxpfennig.haus/make-placid-portfolio/)** · **[See it adapted for my portfolio](https://maxpfennig.haus)** · **[Make your own GitHub copy](https://github.com/new?template_name=make-placid-portfolio&template_owner=mxpf)**

![Make Placid portfolio example](docs/preview.png)

## What you can show

The template includes project pages, an About page and a homepage with an optional introduction. Project galleries can hold individual images, rows, grids, mobile swipe galleries, hosted videos, YouTube videos and animated advertising examples.

You can give each [mobile gallery a name](TECHNICAL.md#mobileGalleryLabel) and adjust [video playback speed](TECHNICAL.md#playbackRate).

Visitors can enlarge images, move between projects and use the site with a keyboard. There are light and dark appearances, plus support for visitors who prefer reduced motion. The build prepares smaller image copies for smaller screens and checks for missing content and files.

## Making it yours

Your words live in editable text files, separate from the page layout. Markdown is the simple text format used for the writing; YAML is the labelled list of settings at the start of each project file. Images and videos live in ordinary folders.

You replace the sample work, set your name and contact details, and adjust the type, colours and spacing. There is no built-in account system or online content editor. If you want to change the site, you work with its files and publish a new copy.

Running and publishing the template takes some development setup. It uses Next.js to turn those files into a website. Once built, the pages can be hosted without a database or an application server running for every visit.

The [setup and editing reference](TECHNICAL.md) covers installation, content examples, gallery options, design settings and publishing.

## The template and the portfolio

[maxpfennig.haus](https://maxpfennig.haus) uses the same foundation, with its own design, content and adaptations. This public template is the reusable starting point. It does not include permission to reuse the portfolio's project work or licensed fonts.

The shared [core package](packages/core/README.md) keeps common design settings available to sites built from this foundation. See the [changelog](CHANGELOG.md) for release history. The 2.0 work is an alpha, so some content fields and shared settings may change before that release is complete.

## Rights and credits

The code uses the [MIT License](LICENSE). Instrument Sans, the included font, has its own open font license. Photos, videos and other demonstration assets have separate terms. Check the [third-party notices](THIRD_PARTY_NOTICES.md) and [image credits](content/image-credits.md) before reusing them.
