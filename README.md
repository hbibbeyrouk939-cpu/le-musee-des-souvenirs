# Le Musée des Souvenirs Retrouvés (2006–2046) — La Nuit de l'Info 2026

- **Live Production URL (Vercel):** `https://le-musee-des-souvenirs.vercel.app`
- **Espace Jury & Preuves (`/defis`):** `https://le-musee-des-souvenirs.vercel.app/defis`
- **Dépôt GitHub :** `https://github.com/hbibbeyrouk939-cpu/le-musee-des-souvenirs`
- **Registre Légal & Licences (100 % Libre):** [`CREDITS.md`](./CREDITS.md)

## Vue d'ensemble
Application web architecturale **3D (WebGL 2)** & **Mode Sobre 2D (RGAA 4.1.2 / EcoIndex A/B)** réalisée pour la **20ème édition de La Nuit de l'Info 2026**.  
Conçue autour d'une **Rotonde Centrale Ouverte (`Open Rotunda + Oculus`)** et de **4 ailes radiales symétriques**, l'exposition présente **12 réussites documentées de l'Humanité (2006–2046)** : 6 jalons historiques (2006–2026) et 6 innovations scientifiques d'avenir (2026–2046) animées par un **shader GLSL `uDissolve`** simulant l'effacement puis la restauration des souvenirs de 2046.

## Scénario de Test Jury (15 secondes)
1. Cliquez **« Visite Guidée Express (60s) »** sur l'écran d'accueil pour parcourir la Rotonde et les 4 ailes sur une courbe `CatmullRomCurve3` (interrompable instantanément par clic ou glisser).
2. Cliquez sur une sculpture 2046 (**ITER**, **MOFs**, **ARNm**, **LISA**, **IA Neuromorphique**, **CarbFix**) puis cliquez **« Stabiliser ce souvenir »** pour déclencher la vague GLSL cyan-or et incrémenter `Mémoire 2046 (0/6 → 6/6)`.
3. Appuyez sur **`M`** pour activer/couper le son spatial (`THREE.PositionalAudio` + carillon Web Audio), ou cliquez **« Écouter la fiche »** (Web Speech API).
4. Cliquez **« Mode Sobre 2D / Accessibilité »** pour démonter complètement WebGL (`0 KB 3D`) et naviguer 100 % au clavier (`RGAA 4.1.2`).
5. Tapez **`2046`** au clavier (ou ouvrez **`/defis`**) pour accéder au `Terminal de l'IA Obscure (2046)`, au `Parcours Pionnières` et au formulaire `Proposer une Réussite 2046`.

## Démarrage Local & Déploiement Vercel
```bash
npm install
npm run typecheck
npm run build
npm run dev
```

## Pipeline de Compression des Actifs 3D (`@gltf-transform/cli`)
Avant de placer vos modèles `.glb` téléchargés (ex. `jwst.glb`, `meandrina-coral.glb`, `petase-enzyme.glb`) dans `public/models/`, exécutez cette chaîne dans l'ordre exact (en conservant les originaux hors de `public/`) :

```bash
# 1. Déduplication, aplatissement, fusion, soudure, simplification et redimensionnement 1024px
npx @gltf-transform/cli dedup raw.glb step1.glb
npx @gltf-transform/cli flatten step1.glb step2.glb
npx @gltf-transform/cli join step2.glb step3.glb
npx @gltf-transform/cli weld step3.glb step4.glb --tolerance 0.0001
npx @gltf-transform/cli simplify step4.glb step5.glb --ratio 0.5 --error 0.001
npx @gltf-transform/cli resize step5.glb step6.glb --width 1024 --height 1024

# 2. Compression GPU VRAM KTX2 (UASTC pour Normal/ORM, ETC1S pour Albedo)
npx @gltf-transform/cli uastc step6.glb step7.glb \
  --slots "{normalTexture,occlusionTexture,metallicRoughnessTexture}" --level 4 --rdo --zstd 18
npx @gltf-transform/cli etc1s step7.glb step8.glb --quality 255

# 3. Compression géométrique finale (Meshopt 5-10x plus rapide au décodage, ou Draco pour taille minimale)
npx @gltf-transform/cli meshopt step8.glb public/models/artifact.glb --level medium
# Alternative Draco :
# npx @gltf-transform/cli draco step8.glb public/models/artifact.glb --method edgebreaker
```

## Vérification Console & `renderer.info`
Dans la console DevTools du navigateur (en mode 3D) :
```js
// Inspecter les Draw Calls, triangles et mémoire GPU
window.__MUSEUM_DEBUG__.getRendererInfo();

// Tester la résilience webglcontextlost et le basculement automatique en Mode Sobre 2D
window.__MUSEUM_DEBUG__.simulateContextLoss();
```
