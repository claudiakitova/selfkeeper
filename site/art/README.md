# The pictures on the website

The number at the end of a name is the picture's width in pixels. Each picture comes in two sizes, and the browser takes the one it needs.

- `2019` to `2025`: Mira's years. `gull` is the bird of 2023, which moves by itself.
- `mira` and `cat`: the first screen. They are two files of one drawing, and the cat is .64 of Mira's height.
- `pixel`, `tram` and `shelf`: the answers.
- `grandpa`: the people section.
- `night` and `night-off`: the hard day, with the light on and off. The ones with `small` in the name are for phones.

Every picture except the night is cut out: it has no background. Most have a rim of paper about 3 pixels wide, in exactly `#f6f1e9`, the page's color, so it isn't seen. `mira` and `cat` have no rim, because they sit on the colored floor. The site has one look, light, on every device.

The night sky is exactly `#25304a`, the same as the section around it.

A new picture under an old name needs the same proportions, or new `width`, `height` and `--a` (its width divided by its height) in `index.html`. How large pictures are shown is set in one place: `--pic` in `style.css`.
