# Visual direction

Use the realism of A with the clearer silhouettes and color separation of B. The approximate 70/30 blend describes taste. It gives artists room to simplify small details while keeping believable proportions, materials and attachment points.

![Original four-style comparison showing photorealistic, stylized, low-poly and retro-futuristic variants](../concepts/00-style-comparison.png)

## No. 27 in five scenes

These six PNGs are AI-generated concept artwork made for RealCar with OpenAI image generation. They illustrate intent. See the [prototype measurements](performance-targets.md) for the first browser scene.

### Garage

![Engine, radiator, brake and spring exposed on the No. 27 coupe](../concepts/01-garage.png)

Give selectable parts clear edges and space. Let players hide panels and inspect mounting hardware. Spend detail on the components they handle.

### Proving grounds

![Suspension under load on staggered test bumps](../concepts/02-proving-grounds.png)

Keep the wheels, body movement and surface changes easy to read. Drive wheel poses from the simulation.

### Arena

![Chase camera following the yellow car toward a pickup and a red rival](../concepts/03-arena.png)

Preserve sight lines through dust. Use contrast and distinctive silhouettes to keep opponents recognizable in small views.

### Aftermath

![Damaged front wheel, collapsed tire, torn fender and escaping steam](../concepts/04-aftermath.png)

Make the failure local. A damaged corner should draw the eye while intact panels preserve the identity of the build.

### Cockpit

![Driver view with analog instruments, yellow roll cage and fixed hood gun](../concepts/05-cockpit.png)

Make installed equipment visible. Only draw a targeting display when the build provides it. Derive instrument markings and needle positions from working gauge scales.

## Production approach

Use original modular models, shared physically based materials, normal maps for fine surface detail and simplified collision shapes. Reserve geometry for silhouettes and moving parts. Use compressed textures, levels of detail, instancing, baked static lighting and bounded effects. Compare representative scenes against the [frame budgets](performance-targets.md).

## Prototype assets

The [Three.js scene](../../src/view) builds the No. 27, wheels, markings, industrial structures, sky and terrain from original geometry, generated textures and lettering. The [duel yard](../../src/view/yard.ts) adds original procedural signs, containers, lights, gun hardware and impact effects. The red No. 84 shares the No. 27 geometry. The concept PNGs stay in the documentation. The HUD uses original inline SVG icons.

Barlow and Barlow Condensed are by the [Barlow Project Authors](https://github.com/jpt/barlow), distributed through Fontsource under the SIL Open Font License 1.1. The [build](../../vite.config.ts) embeds both font licenses and the Three.js (MIT) and Rapier (Apache-2.0) notices in the HTML file.
