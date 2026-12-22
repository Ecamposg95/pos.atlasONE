# De dónde sale el prototipo

No es una imitación: son las pantallas de la caja actual de `atlas-one` (commit `24187690`, rama del PR #14), con una API simulada.

- `mejoras.patch`: lo único que cambia respecto a la caja actual. Se aplica sobre `frontend/`.
- `proto-api.ts`: la API simulada y los datos ficticios.
- `proto-main.tsx`, `proto.css`, `proto.html`, `proto.config.ts`: arranque y compilación.
- `inline.py`: junta todo en un solo `index.html`. Sus rutas apuntan a una carpeta temporal; hay que ajustarlas para volver a usarlo.
