# Arkhron [D&D5e] — Party Inspector

[Português](README.md) | Early test version 0.4.2

A GM-only token and party statistics inspector for Foundry VTT 14 and D&D 5e 5.3.0. Requires Arkhron Hub 0.6.0 or newer. Interface in Brazilian Portuguese, English, Spanish, Russian, German, French and Italian.

## Installation

Open Add-on Modules → Install Module and paste:

```text
https://raw.githubusercontent.com/DMArkhron/Arkhron-Party-Inspector/main/module.json
```

Alternatively, extract the versioned [ZIP](dist/arkhron-party-inspector-v0.4.2.zip) inside a folder named `arkhron-party-inspector` in Data/modules. Enable the module and Arkhron Hub in a D&D 5e world. All scene toolbar shortcuts are in the Hub.

## Features

- Quick inspector for selected scene tokens, including NPCs.
- Persistent world-specific party board with manually pinned tokens.
- Drag world actors from the Actors directory into the board; search cards and collapse stat groups.
- Green HP bars and visual metrics, with chips for movement, saving throws and defensive traits.
- Class and level summaries, including multiclass characters; visual field configuration with bulk selections.
- Independently configurable fields for each inspector: HP, AC, spell save DC, spell attack, passive skills, movement, senses, saving throws, abilities, immunities, resistances, vulnerabilities, conditions, spell slots and more.
- Open character sheets or locate tokens in the current scene.
- Alt+P opens the party board.
- Read-only actor and token inspection using ApplicationV2.

## Testing

Run `node --test tests/stats.test.mjs`. Data extraction tests pass; in-game validation is still pending. Test in a sandbox before using in a live campaign.

## License

MIT — see LICENSE.
