# The drawings

The site is one house. Eight workers have a room each, and the ninth belongs to the visitor. The pictures came out of Studio, our own worker, and everything on the page follows from how they are made.

## One file, two times of day

A drawing is stored as light lines on black. That is the room at night. To switch the lamp on, the page turns the same file around and multiplies it with a warm light:

```css
.dark { mix-blend-mode: screen; }
.lit  { filter: invert(1) contrast(1.35); mix-blend-mode: multiply; }
```

So a lit room, a dark room and the house in the morning are one download. [`components/shared/House.jsx`](../components/shared/House.jsx) does it.

## The screens are real

The computers in the drawings are empty rectangles with known corners. The page puts something on them: a real answer, a film, a site made by Builder that runs in a frame. When you add a drawing, measure its screen and write it into `ROOMS`.

What a screen shows is a real task, or it is called an example.

## Keeping it light

| Rule | Why |
|---|---|
| AVIF, with WebP for older browsers | A third to a half of the size, and ink lines survive it well |
| Smaller files for phones, in `public/h/m/` | A phone cannot show more |
| The house loads before everything else | It is the first thing people see |
| Nothing below loads until it is near | Most visitors never scroll that far |
| Small things are cut into files of their own, in `public/h/o/` | A bell of 5 KB instead of a room of 200 |

On a phone with an ordinary connection this took the first picture from 13.8 seconds to 3.5.

## Colors and letters

Ink `#12151B`, lamp `#F0B48C`, and for pages in daylight `#F2F4F4` with `#A4552A`. Headlines are set in Schib, and the part that is said softly in News italic. Corners are 4 pixels, everywhere.
