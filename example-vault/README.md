# Example vault

Two invented hackathons, so that `node core/events.mjs` shows something right after the download. Their dates move along with today, so the example never gets old.

A vault is a folder with Markdown notes. Obsidian shows it nicely, but any editor will do.

## Use your own notes

1. Copy the folder `Wiki` from here to a place of your own, for example into your Obsidian vault.
2. Make a file called `core/config.local.json` and write down where that place is. Use `/`, also on Windows. Git leaves this file out, so the path stays with you.

   ```json
   { "vaults": ["C:/Users/you/Documents/My vault"] }
   ```

3. Make a note for your hackathon and fill it in from the rules page:

   ```
   node core/events.mjs new "Name of the hackathon"
   ```

4. Link the new note in `Hackathons-Index.md` and in the season note. Then delete the two invented events and the lines that link to them.
5. See what is still missing:

   ```
   node core/events.mjs check
   ```

The fields are explained in [Event-Template.md](Wiki/Hackathons/Events/Event-Template.md).
