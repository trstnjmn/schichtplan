# Shift Schedule App for the Service Department

This project is a **shift schedule application for the Service Department at Jehovah's Witnesses conventions**. It enables the management of personnel and their assignments to various shifts.

The app offers the following core functionalities:

  * **Flexible Team Management:** Create and assign multiple teams to employees.
  * **Employee Details:** Record when each employee is available and if they possess special qualifications like **radio training** or **evacuation training**.
  * **Comprehensive Shift Planning:** Plan 4 regular shifts per day, plus additional **continuous shifts**.
  * **Real-time Database:** All data is stored and synchronized in real-time using Firebase Firestore.
  * **Simple Access Control:** A client-side password protection system regulates access to the app.
  * **User-Friendly:** The design is responsive and optimized for various devices.

-----

## Table of Contents

  * [Features](https://www.google.com/search?q=%23features)
  * [Getting Started](https://www.google.com/search?q=%23getting-started)
      * [Prerequisites](https://www.google.com/search?q=%23prerequisites)
      * [Local Setup](https://www.google.com/search?q=%23local-setup)
      * [Setting up Google Firebase](https://www.google.com/search?q=%23setting-up-google-firebase)
  * [Deployment to Vercel (Free Tier)](https://www.google.com/search?q=%23deployment-to-vercel-free-tier)
  * [Learn More](https://www.google.com/search?q=%23learn-more)
  * [Contributions](https://www.google.com/search?q=%23contributions)

-----

## Features

  * **Employee Management:** Organize and view your team members.
  * **Shift Assignment:** Assign employees to various shifts/positions.
  * **Team Filtering:** Filter views by specific teams (e.g., Blau, Rot, Gelb).
  * **Real-time Updates:** Data is synchronized in real-time using Firebase Firestore.
  * **Password Protection:** Simple client-side password protection for access.
  * **Responsive Design:** Optimized for various screen sizes.

-----

## Getting Started

Follow these steps to get your project up and running locally and deploy it.

### Prerequisites

Before you begin, ensure you have the following installed:

  * **Node.js**: Version 18 or higher (comes with npm)
  * **npm** or **Yarn** or **pnpm** or **Bun**: Your preferred JavaScript package manager.
  * **Git**: For cloning the repository.

### Local Setup

1.  **Clone the Repository:**
    First, clone this project to your local machine:

    ```bash
    git clone [YOUR_REPOSITORY_URL]
    cd schichtplan
    ```

2.  **Install Dependencies:**
    Navigate into the project directory and install the required packages. Use the package manager you prefer:

    ```bash
    npm install
    # or
    yarn install
    # or
    pnpm install
    # or
    bun install
    ```

    This will install all dependencies listed in your `package.json`, including:

      * `next` (v15.2.4)
      * `react`, `react-dom` (v19.0.0)
      * `firebase` (v11.6.0)
      * `flatpickr` (v4.6.13)
      * `flyonui` (v2.0.1)
      * `jspdf` (v3.0.1)
      * `papaparse` (v5.5.2)
      * And development dependencies like `tailwindcss`, `@types/react`, etc.

3.  **Configure Environment Variables:**
    Your project relies on environment variables for Firebase connection and a simple access password.

      * Create a new file named `.env.local` in the root of your project.
      * Copy the content from `.env.example` into your new `.env.local` file.
      * **Crucially, replace the placeholder values (`YOUR_..._HERE`) with your actual Firebase configuration and your desired app password.**

    **`.env.local` example:**

    ```
    NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSy...
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
    NEXT_PUBLIC_FIREBASE_DATABASE_URL=https://your-project-default-rtdb.europe-west1.firebasedatabase.app
    NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
    NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
    NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=1234567890
    NEXT_PUBLIC_FIREBASE_APP_ID=1:1234567890:web:abcdef123456
    NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=G-ABCDEFG

    NEXT_PUBLIC_APP_PASSWORD=MySecretAppPassword!
    ```

    **Note:** The `NEXT_PUBLIC_` prefix is essential for variables accessible on the client side in Next.js. The `APP_PASSWORD` here is also prefixed for client-side access.

4.  **Run the Development Server:**
    Once your `.env.local` is configured, start the development server:

    ```bash
    npm run dev
    # or
    yarn dev
    # or
    pnpm dev
    # or
    bun dev
    ```

5.  **Open in Browser:**
    Your application will now be running locally. Open [http://localhost:3000](https://www.google.com/search?q=http://localhost:3000) in your web browser to view it. You'll be prompted for the `NEXT_PUBLIC_APP_PASSWORD` you set.

-----

### Setting up Google Firebase

This project uses Google Firebase for its backend, including **Firestore** for the database and **Authentication** for user management.

1.  **Create a Firebase Project:**

      * Go to the [Firebase Console](https://console.firebase.google.com/).
      * Click **"Add project"** and follow the on-screen instructions to create a new project.

2.  **Add a Web App to Your Firebase Project:**

      * Once your project is created, click the **"Web" icon** ( `</>` ) to add a web app.
      * Register your app, giving it a nickname. Hosting is optional for this setup if you're deploying with Vercel.
      * You'll then be presented with your Firebase configuration object (e.g., `apiKey`, `authDomain`, `projectId`, etc.). **Copy these values carefully.** These are the values you'll paste into your `.env.local` file (and later into Vercel).

3.  **Set up Firestore Database:**

      * In the Firebase Console, navigate to **"Firestore Database"** from the left-hand menu.
      * Click **"Create database"**.
      * Choose **"Start in production mode"** (you can adjust security rules later if needed, but for development, this is fine).
      * Select a **location** for your database.
      * Click **"Enable"**.
      * Once enabled, create a collection named `team` and a collection named `mitarbeiter` (and any other collections your app might use, e.g., `position`). Ensure your `team` collection has documents with at least a `team` (string) field and a `link` (string, optional) field.

4.  **Enable Firebase Authentication:**

      * In the Firebase Console, go to **"Authentication"** from the left menu.
      * Click **"Get started"**.
      * Under the **"Sign-in method"** tab, enable the authentication providers you intend to use (e.g., **Email/Password** if your app manages user accounts beyond the simple app password, though your current app seems to use a single `APP_PASSWORD`).
          * **Note:** Your current application uses a simple client-side `APP_PASSWORD` for access. If you plan to implement multi-user login with Firebase Auth, you would enable Email/Password, Google Sign-In, etc., here.

5.  **Firebase Security Rules (Important\!):**
    By default, Firestore in "production mode" has strict security rules. For your app to read/write data, you'll need to adjust them.

      * In the Firebase Console, navigate to **"Firestore Database"** \> **"Rules"** tab.
      * For testing/development, you might temporarily use permissive rules, but **for production, always implement granular rules**.
      * **Example of permissive rules (use with caution for production):**
        ```firestore
        rules_version = '2';
        service cloud.firestore {
          match /databases/{database}/documents {
            match /{document=**} {
              allow read, write: if true; // VERY INSECURE! DO NOT USE IN PRODUCTION!
            }
          }
        }
        ```
      * **For a more secure setup (adjust based on your data model):**
        ```firestore
        rules_version = '2';
        service cloud.firestore {
          match /databases/{database}/documents {
            // Allow authenticated users to read/write their own data
            // And potentially read public data like 'teams'
            match /team/{teamId} {
              allow read: if true; // Teams can be read by anyone
              allow write: if request.auth != null; // Only authenticated users can write/update teams
            }
            match /mitarbeiter/{mitarbeiterId} {
              allow read: if true; // Mitarbeiter can be read by anyone
              allow write: if request.auth != null; // Only authenticated users can write/update mitarbeiter
            }
            // ... apply similar rules to other collections like 'position'
          }
        }
        ```
      * **Publish your rules** after making changes.

-----

## Deployment to Vercel (Free Tier)

Vercel provides a seamless way to deploy Next.js applications directly from your Git repository (GitHub, GitLab, Bitbucket). The free tier is usually sufficient for personal projects.

1.  **Push Your Code to GitLab:**
    Ensure all your project changes, **except for the `.env.local` file** (which should be in your `.gitignore`), are pushed to your GitLab repository. The `.env.example` file **should** be pushed.

    ```bash
    git add .
    git commit -m "Initial commit for deployment"
    git push origin main # or your branch name
    ```

2.  **Connect Vercel to Your GitLab Account:**

      * Go to [vercel.com/new](https://vercel.com/new).
      * Click **"Continue with Git"** and choose **GitLab**. You'll be prompted to authorize Vercel to access your GitLab repositories.

3.  **Import Your Project:**

      * Once connected, Vercel will list your GitLab repositories. Select the `schichtplan` repository.
      * Vercel will usually auto-detect that it's a Next.js project and pre-fill the build settings. Leave them as default unless you have custom requirements.

4.  **Configure Environment Variables on Vercel:**
    **This is crucial for your application to work on Vercel.**

      * During the import process, or later in your Project Settings (`Settings > Environment Variables`), add the environment variables from your `.env.local` file.
      * For each variable (e.g., `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_APP_PASSWORD`), enter its **Name** and its **Value**.
      * Ensure you select **all relevant environments** (Production, Preview, Development) for each variable.
      * **Example (Vercel Dashboard):**
          * **Name:** `NEXT_PUBLIC_FIREBASE_API_KEY`
          * **Value:** `YOUR_ACTUAL_FIREBASE_API_KEY`
          * **Environments:** `Production`, `Preview`, `Development`

5.  **Deploy Your Project:**

      * After configuring environment variables, click **"Deploy"**.
      * Vercel will now fetch your code from GitLab, install dependencies, build the project, and deploy it.
      * Once the deployment is complete, you'll get a unique URL where your live application is accessible. Vercel also provides a custom domain feature if you wish to use your own domain.

6.  **Automatic Deployments:**

      * From now on, every time you push new changes to the `main` (or default) branch of your GitLab repository, Vercel will automatically trigger a new build and deploy the updated version of your application.

-----

## Learn More

To learn more about Next.js and deployment:

  * [Next.js Documentation](https://nextjs.org/docs) - Learn about Next.js features and API.
  * [Learn Next.js](https://nextjs.org/learn) - An interactive Next.js tutorial.
  * [Next.js Deployment Documentation](https://nextjs.org/docs/app/building-your-application/deploying) - More details on deploying Next.js apps.
  * [Vercel Platform](https://vercel.com/new) - The easiest way to deploy your Next.js app.

-----

## Contributions

Feel free to explore the code, open issues for bugs or feature requests, or submit pull requests.
