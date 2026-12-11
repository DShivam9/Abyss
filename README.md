<h1 align="center">Abyss</h1>

<p align="center"><strong>Animated React components, tuned by hand.</strong></p>

<p align="center">
  22 interactions built on shaders, scroll, 3D and physics.<br />
  Tweak them live, or hand them to your agent.
</p>

<p align="center">
  <a href="https://abssy.vercel.app/collection">Collection</a> ·
  <a href="https://abssy.vercel.app/docs">Docs</a> ·
  <a href="#install">Install</a> ·
  <a href="#use-it-with-your-agent">Agents</a> ·
  <a href="https://abssy.vercel.app/releases">Releases</a>
</p>

<table>
  <tr>
    <td colspan="2"><a href="https://abssy.vercel.app/components/gimbal-stream"><img src=".github/readme/gimbal-stream.webp" alt="Gimbal Stream" /></a></td>
    <td colspan="2"><a href="https://abssy.vercel.app/components/cyclorama-matrix"><img src=".github/readme/cyclorama-matrix.webp" alt="Cyclorama Matrix" /></a></td>
    <td colspan="2"><a href="https://abssy.vercel.app/components/polyptych-formation"><img src=".github/readme/polyptych-formation.webp" alt="Polyptych Formation" /></a></td>
  </tr>
  <tr>
    <td colspan="3"><a href="https://abssy.vercel.app/components/logo-folio"><img src=".github/readme/logo-folio.webp" alt="Logo Folio" /></a></td>
    <td colspan="3"><a href="https://abssy.vercel.app/components/theme-toggle-redesign"><img src=".github/readme/theme-toggle-redesign.webp" alt="Theme Toggle Redesign" /></a></td>
  </tr>
</table>

## What's inside

Every component has a live preview with settings you can tweak, and the full source to read or copy. New ones land regularly.

| Category    | Count | What you'll find                                                 |
| ----------- | ----: | ---------------------------------------------------------------- |
| Scroll      |     7 | Curved feeds, pinned reveals, photos that dissolve as you scroll |
| Interaction |     5 | Cursor trails, physics toys, loaders and a theme switch you pull |
| 3D          |     4 | Card carousels, photo spheres and curved grids you can drag      |
| Gallery     |     4 | Photo walls, card reels and an audio index with artwork          |
| Text        |     2 | Type that scrambles on click or opens into video on hover        |

Browse all of them in the [collection](https://abssy.vercel.app/collection).

## Install

Add any component with the [shadcn](https://ui.shadcn.com/docs/cli) CLI:

```bash
npx shadcn@latest add https://abssy.vercel.app/r/gimbal-stream.json
```

Swap `gimbal-stream` for any component name from the [collection](https://abssy.vercel.app/collection). The files land in `components/<name>/` and any packages it needs (`three`, `gsap`, `lenis`) install with it.

Prefer to copy by hand? Open a component's page, copy the source, and paste it into your project.

## Use it with your agent

Every component page has a **Copy prompt for your AI** button. Paste it into Claude Code, Cursor, Codex or Antigravity and it installs and wires the component for you.

Abyss also works with the shadcn MCP server, so your agent can browse and add components on its own. Add the registry to your `components.json`:

```json
{
  "registries": {
    "@abyss": "https://abssy.vercel.app/r/{name}.json"
  }
}
```

Then connect your client, for example `npx shadcn@latest mcp init --client claude`, and ask for what you need.

## Contributing

Ideas and fixes are welcome. Open an issue before starting a new component or a big change. Read the [contribution guide](./CONTRIBUTING.md) for setup and rules.

## License

[Apache 2.0](./LICENSE). Free for personal and commercial use.
