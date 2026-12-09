## H.E.A.T. Frontend Setup Documentation

This guide will help you set up the frontend application for the Home Energy
Analysis Tool (H.E.A.T.) project. Please follow these instructions carefully.

---

### Repository Setup

1. **Fork the repository**  
   Go to the
   [home-energy-analysis-tool repository](https://github.com/codeforboston/home-energy-analysis-tool)
   and click the "Fork" button at the top right to create your own copy of the
   repository.

2. **Clone your forked repository**  
   After forking, clone your fork to your local machine using the following
   command (replace `your-username` with your GitHub username):

   ```bash
   git clone git@github.com:your-username/home-energy-analysis-tool.git
   ```

3. **Navigate to the project directory**  
   Change into the `heat-stack` directory within the project:

   ```bash
   cd home-energy-analysis-tool/heat-stack
   ```

---

### Node.js Setup

> **Windows + WSL users: before installing Node, check where the project is.**
> Clone the project inside WSL's own Linux file system (for example `~/code`),
> not under `/mnt/c/...` (your Windows drive), and do every step below in the
> WSL terminal. Two reasons:
>
> - **Speed:** WSL reads and writes files on the Windows drive much more slowly,
>   and folders synced by OneDrive are slower still. `npm install` creates tens
>   of thousands of files, so it can take 10+ minutes there instead of 1–2.
> - **The right Node:** installing nvm from the WSL terminal (it doesn't matter
>   which directory you're in to install node) gives you the Linux (WSL) version
>   of Node. Using Windows Node on a project you also use from WSL breaks
>   `node_modules` and `python/.venv`, which only work on the system that
>   installed them.
>
> **How to know you are in your Linux directory**
>
> Run `pwd` (print the current folder) in the project folder. If it starts with
> `/mnt/c`, clone the repository again inside your WSL home folder (`~`) and
> work from that copy:
>
> ```bash
> mkdir -p ~/path/where/you/want/this/project
> cd ~/path/where/you/want/this/project
> git clone git@github.com:your-username/home-energy-analysis-tool.git
> ```
>
> `mkdir -p` creates the folder (and any missing folders above it) if it does
> not exist yet, because `cd` fails on a folder that doesn't exist. `git clone`
> then creates a `home-energy-analysis-tool` folder inside it.
>
> To see these files in Windows File Explorer, paste
> `\\wsl$\<distro name>\home\<your-username>` into File Explorer's address bar
> (to the left of the search bar; you can in fact type things into it), or run
> `explorer.exe .` from that folder in the WSL terminal.

The project requires Node.js version 22.
[Use Node Version Manager (NVM)](https://github.com/nvm-sh/nvm/blob/master/README.md)
for managing Node.js versions (nvm is preinstalled in coding spaces).

#### Install NVM (Official Method)

NVM is the version manager for NPM, but is not necessary to use it. If you do
not install NVM, skip `nvm` steps during setup.

1. Download and install NVM:

   In bash shell:

   ```bash
   curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
   ```

   If curl does not work, please download node.js version 22 manually:
   https://nodejs.org/en/download/current

   If using mac, install with `brew install nvm`.

2. Restart your terminal. Ensure NVM is installed by running:
   ```bash
   nvm --version
   ```
   If command cannot be found, add nvm to your environment variable (PATH).
3. Install Node.js version 22 with the latest npm:
   ```bash
   nvm install 22 --latest-npm
   ```
4. Use Node.js version 22:
   ```bash
   nvm use 22
   ```

---

### Install Dependencies and Build

> **Windows + WSL users: the order of setup matters.**
>
> ✅ **Do it in this order:**
>
> 1. Install the Windows Subsystem for Linux (WSL) using these
>    [instructions](https://learn.microsoft.com/en-us/windows/wsl/install).
> 2. In the WSL terminal, install Node with nvm (see
>    [Install NVM (Official Method)](#install-nvm-official-method)).
> 3. In the WSL terminal, clone the project into your WSL home folder (for
>    example `cd ~`, then `git clone ...`).
> 4. Then install the node modules (step 3 below).
>
> ❌ **Avoid this order:** cloning the project on Windows first, then installing
> WSL, then installing Node in WSL, then running `npm install` from WSL. The
> project then lives on the Windows drive (`/mnt/c/...` in WSL), and WSL has to
> pay a flat time tax at reading and writing each file there and, if OneDrive
> syncs the folder, slows down. `npm install` writes tens of thousands of files,
> so it can take 10+ minutes instead of 1–2, and every later build and test is
> slower too.
>
> **Already cloned on Windows?** Run `pwd` in the project folder. If the path
> starts with `/mnt/c`, push any work you want to keep, clone the project again
> from your WSL home folder, and continue from that copy.

1. Change directory to heat-stack
   ```
   cd heat-stack
   ```
2. Use Node.js version 22:
   ```bash
   nvm use 22
   ```
3. Install project dependencies:
   ```bash
   npm install
   ```
4. Set up Python and build the rules engine into the `public/pyodide-env`
   folder. Before you run `buildpy`, you need to install `uv` (step 2 of the
   [Python README](https://github.com/codeforboston/home-energy-analysis-tool/blob/main/python/README.md#local-environment-setup)).

   ```bash
   npm run buildpy
   ```

   This works the same on macOS, Linux and Windows. Besides building the rules
   engine, it installs the Python tools and sets up the
   [pre-commit checks](https://github.com/codeforboston/home-energy-analysis-tool/blob/main/python/README.md#pre-commit-verification)
   that run on every commit. Everyone needs this, even if you only work on
   JavaScript. Run it again whenever the Python code changes.

   **Windows + WSL users:** use one system per project folder. `node_modules`
   and `python/.venv` only work on the system that installed them. Inside WSL,
   `which npm` should show a Linux path, not one starting with `/mnt/c` (which
   is the Windows npm). If it starts with `/mnt/c`, install Node inside WSL:

   1. In your WSL terminal, follow steps 1–3 of
      [Install NVM (Official Method)](#install-nvm-official-method) at the top
      of this file.
   2. Close and reopen the WSL terminal. `which npm` should now show a path
      starting with `/home/<your-username>/.nvm/`.
   3. If `pwd` shows the project under `/mnt/c`, move it into WSL first (see the
      note at the top of this section). Then, in `heat-stack`, delete the
      Windows-installed packages and reinstall them:
      ```bash
      rm -rf node_modules
      npm install
      ```

5. Copy the example environment file into a new `.env` file:
   ```bash
   cp .env.example .env
   ```
6. Setup the SQLite Database:
   ```bash
   npm run setup
   ```
7. Seed the Database:
   ```bash
   npx prisma db seed
   ```
8. Start the development server:
   ```bash
   npm run dev
   ```

Note: After the initial setup, run commands 6-8 to start up the project again.

- The login is Kody (ask team for password)

If you encounter errors during this process, try the following steps:

- Delete the `node_modules` folder and `package-lock.json` file:
  ```bash
  rm -rf node_modules package-lock.json
  ```
- Reinstall dependencies:
  ```bash
  npm install
  ```
- Run the development server again:
  ```bash
  npm run dev
  ```

---

### Setting Up in GitHub Codespaces

If using GitHub Codespaces, follow these steps:

1. Navigate to the project directory:
   ```bash
   cd heat-stack
   ```
2. Create an environment file:
   ```bash
   cp .env.example .env
   ```
3. Use Node.js version 22 with latest npm:
   ```bash
   nvm install 22 --latest-npm
   nvm use 22
   ```
4. Install dependencies and build (some errors due to headless mode at the end
   of `npm run setup` are okay):
   ```bash
   pip install uv
   npm install
   npm run buildpy
   npm run setup
   npx prisma db seed # create kody user
   npm run dev
   ```
5. Disable auto-save in VSCode (this is to avoid auto recompiling and page
   refresh while making changes):
   - Go to **File** > **Preferences** > **Settings**.
   - Search for "Auto Save" and uncheck it.
   - For reference, see
     [this Stack Overflow post](https://stackoverflow.com/a/76659316/14144258).

---

### Committing your changes

Before committing your changes, make sure to lint `npm run lint` and format
`npm run format`

---

### Handling Special Cases

#### Updating Pyodide

If the version of Pyodide changes or you encounter issues with the Pyodide
environment:

1. Copy the necessary Pyodide files:
   ```bash
   cp ./node_modules/pyodide/* public/pyodide-env/
   ```
2. Ensure the correct `numpy` wheel file is in the `public/pyodide-env` folder.
   If missing:
   - Download the latest Pyodide release from
     [Pyodide releases](https://github.com/pyodide/pyodide/releases).
   - Extract the file and locate the `numpy` wheel file.
   - Copy it into the `public/pyodide-env` folder.
3. Check the Pyodide version:
   ```bash
   npm list pyodide
   ```
   Ensure the `numpy` file matches the version.

#### Fixing Loader Errors

If you encounter a loader error, run:

```bash
npm run postinstall
```

---

### Additional Notes

- The `npm audit fix` command can resolve minor dependency issues.
- For a clean setup, ensure sufficient disk space (at least 1GB).

---

### Script Overview

Below is a table summarizing the available scripts in the project:

| **Script**                 | **Description**                                                                  |
| -------------------------- | -------------------------------------------------------------------------------- |
| `npm run build`            | Runs all build-related tasks.                                                    |
| `npm run build:icons`      | Generates icons for the project.                                                 |
| `npm run build:remix`      | Builds the Remix application using Vite.                                         |
| `npm run build:server`     | Builds the server files.                                                         |
| `npm run predev`           | Prepares the environment before starting development (e.g., generates icons).    |
| `npm run dev`              | Starts the development server.                                                   |
| `npm run prisma:studio`    | Launches the Prisma Studio UI for database management.                           |
| `npm run format`           | Formats the codebase using Prettier.                                             |
| `npm run lint`             | Lints the codebase using ESLint.                                                 |
| `npm run setup`            | Runs setup tasks including building, migrations, and Playwright setup.           |
| `npm run start`            | Starts the application in production mode.                                       |
| `npm run start:mocks`      | Starts the application with mock data in production mode.                        |
| `npm run test`             | Runs unit tests and builds the Python rules engine.                              |
| `npm run buildpy`          | Builds the Python rules engine and copies it to the `public/pyodide-env` folder. |
| `npm run coverage`         | Runs tests and generates a coverage report.                                      |
| `npm run test:e2e`         | Runs end-to-end tests interactively.                                             |
| `npm run test:e2e:run`     | Runs end-to-end tests in CI mode.                                                |
| `npm run test:e2e:install` | Installs dependencies for Playwright end-to-end tests.                           |
| `npm run typecheck`        | Checks TypeScript types.                                                         |
| `npm run validate`         | Validates the project by running linting, type-checking, and testing.            |

---

### Epic Stack Docs:

<div align="center">
  <h1 align="center"><a href="https://www.epicweb.dev/epic-stack">The Epic Stack 🚀</a></h1>
  <strong align="center">
    Ditch analysis paralysis and start shipping Epic Web apps.
  </strong>
  <p>
    This is an opinionated project starter and reference that allows teams to
    ship their ideas to production faster and on a more stable foundation based
    on the experience of <a href="https://kentcdodds.com">Kent C. Dodds</a> and
    <a href="https://github.com/epicweb-dev/epic-stack/graphs/contributors">contributors</a>.
  </p>
</div>

```sh
npx create-epic-app@latest
```

[![The Epic Stack](https://github-production-user-asset-6210df.s3.amazonaws.com/1500684/246885449-1b00286c-aa3d-44b2-9ef2-04f694eb3592.png)](https://www.epicweb.dev/epic-stack)

[The Epic Stack](https://www.epicweb.dev/epic-stack)

<hr />

## Watch Kent's Introduction to The Epic Stack

[![Epic Stack Talk slide showing Flynn Rider with knives, the text "I've been around and I've got opinions" and Kent speaking in the corner](https://github-production-user-asset-6210df.s3.amazonaws.com/1500684/277818553-47158e68-4efc-43ae-a477-9d1670d4217d.png)](https://www.epicweb.dev/talks/the-epic-stack)

["The Epic Stack" by Kent C. Dodds](https://www.epicweb.dev/talks/the-epic-stack)

## Docs

[Read the docs](https://github.com/epicweb-dev/epic-stack/blob/main/docs)
(please 🙏).

## Support

- 🆘 Join the
  [discussion on GitHub](https://github.com/epicweb-dev/epic-stack/discussions)
  and the [KCD Community on Discord](https://kcd.im/discord).
- 💡 Create an
  [idea discussion](https://github.com/epicweb-dev/epic-stack/discussions/new?category=ideas)
  for suggestions.
- 🐛 Open a [GitHub issue](https://github.com/epicweb-dev/epic-stack/issues) to
  report a bug.

## Branding

Want to talk about the Epic Stack in a blog post or talk? Great! Here are some
assets you can use in your material:
[EpicWeb.dev/brand](https://epicweb.dev/brand)

## Thanks

You rock 🪨
