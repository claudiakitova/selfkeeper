# The pictures on the website

The number at the end of a name is the picture's width in pixels. Each picture comes in two sizes, and the browser takes the one it needs.

- `2019` to `2025`: Mira's years. `gull` is the bird of 2023, which moves by itself.
- `mira` and `cat`: the first screen. They are two files of one drawing, and the cat is .64 of Mira's height.
- `pixel`, `tram` and `shelf`: the answers.
- `grandpa`: the people section.
- `night` and `night-off`: the hard day, with the light on and off. The ones with `small` in the name are for phones.

Every picture except the night is cut out: it has no background, and around it there is a rim of paper about 3 pixels wide on the screen, in exactly `#f6f1e9`. That is the page's color in the light, so the rim isn't seen there. On the dark page it is seen, and it keeps dark hair and the black cat apart from the page.

The night sky is exactly `#25304a`, the same as the section around it.

A new picture under an old name needs the same proportions, or new `width`, `height` and `--a` (its width divided by its height) in `index.html`. How large pictures are shown is set in one place: `--pic` in `style.css`.
