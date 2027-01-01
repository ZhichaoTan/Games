# Galaxy coats that were taken back

Each file here takes back a permit for the Galaxy coat (星河) of Tilty Tails. The name of a file is the number of the player's save, such as `ABCD2345.txt`; the next one for the same player is `ABCD2345-2.txt`. Inside is one signed text, or several, one on each line. It says for which animals and up to which minute the permits of this player end. There is no name of anybody in it.

The author makes the text on the page `star.html` with 撤回 (Take back). Nobody else can make one, because it is signed with the author's private key; the key is not in this repository. The page then opens GitHub with the file filled in, or gives a text that can be passed on to whoever works on this repository.

- The file counts as soon as it is on `main` and the site is published, about a minute later. Nothing has to be built.
- The game looks for the file of its own player at the start, when somebody comes back to the page and every ten minutes, and in a room for the files of the others who wear the coat.
- Please do not delete or change files here. Who gets a new permit later can wear the coat again although the file is still there.

How it works: `tails/src/core/76-permit.js` and the end of `tails/src/app/48-star.js`.
