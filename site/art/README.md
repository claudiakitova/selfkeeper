# The pictures on the website

The number at the end of a name is the picture's width in pixels. Each picture comes in two sizes, and the browser takes the one it needs.

- `2019` to `2026`: Irene's years. `gull` is the bird of 2023, which moves by itself.
- `irene` and `cat`: the first screen. They are two files of one drawing, and the cat is .64 of Irene's height.
- `pixel`, `tram` and `shelf`: the answers.
- `grandpa`: the people section.
- `lying`: Help. Irene is cut off on the right, so the picture always stands in the right corner of the card.
- `me`: the app's first page, photographed from the app's own build with Irene's life. It is shown on phones, in "On your phone".
- `night` and `night-off`: the hard day, with the light on and off. The ones with `small` in the name are for phones.

Every picture except the night is cut out: it has no background. Most have a rim of paper about 3 pixels wide in `#f6f1e9`, the page's color. So they stand only on that color: on a white card, on beige or on pink the rim shows, like a sticker. That is why the answers in "Ask about your own life" have their pictures below the white card, not on it. `irene` and `cat` have no rim, because they sit on the colored floor, `pixel` has none, because it also lies on the white card, and `lying` has none, because it lies on mint. The site has one look, light, on every device.

The night sky is exactly `#25304a`, the same as the section around it.

A new picture under an old name needs the same proportions, or new `width`, `height` and `--a` (its width divided by its height) in `index.html`. Make the small size by halving the large one: other ways of resizing leave the rim lighter than the page. How large pictures are shown is set in one place, `--pic` in `style.css`: a picture is as wide as its column or as high as `--pic`, whichever comes first.
