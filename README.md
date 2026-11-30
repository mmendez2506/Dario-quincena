# Mi Quincena de Darío

App personal para administrar el presupuesto de cada quincena: categorías, gastos, meta de ahorro y en qué se va el dinero. Hecha con Next.js + Supabase, pensada primero para el celular (se puede instalar en la pantalla de inicio).

Arranca **vacía**: la primera vez te guía para poner tu nombre, tu ingreso y tus categorías.

---

## 1. Crear la base de datos (Supabase)

1. Entra a [supabase.com](https://supabase.com) y crea un **proyecto nuevo** (región: la más cercana, por ejemplo *East US*).
2. Ve a **SQL Editor → New query**, pega **todo** el contenido de `supabase/instalar.sql` y dale **Run**. Debe decir "Listo: base creada".
3. Ve a **Project Settings → API** y copia:
   - **Project URL** (algo como `https://xxxx.supabase.co`)
   - **anon public key** (empieza con `eyJ...`)

> Nunca uses ni compartas la **service_role key**: esa sí es secreta.

## 2. Correrla en tu computadora

Necesitas Node.js 22.

1. Copia el archivo `.env.example` con el nombre `.env.local` y pega ahí tu URL y tu anon key.
2. En la terminal, dentro de la carpeta:

```bash
npm install
npm run dev
```

3. Abre `http://localhost:3000`.

## 3. Subirla a GitHub

```bash
git init
git add -A
git commit -m "Mi Quincena de Darío"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/mi-quincena-dario.git
git push -u origin main
```

(Primero crea el repositorio vacío `mi-quincena-dario` en GitHub. El archivo `.env.local` no se sube: está en `.gitignore`.)

## 4. Publicarla (Vercel)

1. En [vercel.com](https://vercel.com) → **Add New → Project** → importa el repositorio `mi-quincena-dario`.
2. En **Environment Variables** agrega las dos:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
3. **Deploy**. Cada `git push` vuelve a publicar solo.

En el celular, abre el link y elige **"Agregar a pantalla de inicio"**.

---

## Estructura

```
app/page.tsx            pantalla principal: navegación y hojas
app/globals.css         estilos (primero celular, luego computadora)
components/             Inicio, Movimientos, Presupuesto, Ajustes…
lib/useQuincena.ts      todo lo que lee y escribe en Supabase
lib/period.ts           cálculo de quincenas según los días de pago
public/portada-perrito.jpg  la imagen de portada del Inicio
supabase/instalar.sql   crea la base vacía
```

## Comandos

```bash
npm run build   # compila
npm run lint    # revisa el código
npm test        # corre las pruebas
```
