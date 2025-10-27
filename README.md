# Photo Gallery Desktop App

A desktop application for organizing and creating photo albums from multiple source folders.

## Features

### Configuration Tab
- Select multiple source folders containing photos (jpg, png, JPG, PNG)
- Select a target folder where albums will be created
- Easy folder management with add/remove functionality

### Gallery Tab
- Chronological display of all images from source folders
- Filter by Year and Year-Month
- Only shows filters with actual photos
- Selection mode with 70/30 split layout
- Create albums by copying selected photos to target folder
- Configurable max images displayed (default: 200)

### Albums Tab
- Browse all created albums
- View images within each album
- Delete images from albums (removes from album folder only)
- Real-time image count updates

## How to Use

### Development

1. Install dependencies:
```bash
npm install
```

2. Run the app in development mode:
```bash
npm run dev
```

This will start both the Vite dev server and Electron.

### Building for Production

```bash
npm run build
npm start
```

## Workflow

1. **Configure Sources**:
   - Open the Configuration tab
   - Click "Add Source Folders" to select folders containing your photos
   - Click "Select Target Folder" to choose where albums will be created
   - Click "View Gallery" when ready

2. **Browse Photos**:
   - Use Year and Month filters to narrow down photos
   - Click on images to select them
   - Selection mode automatically activates with a right panel
   - Adjust max images displayed in Configuration if needed

3. **Create Albums**:
   - Click "Add to Selection" to move selected photos to the basket
   - Enter an album name in the right panel
   - Click "Create Album" to copy photos to `[target-folder]/[album-name]/`

4. **Manage Albums**:
   - Switch to Albums tab to view all created albums
   - Click an album to see its images
   - Delete unwanted images from albums (original files remain in source folders)

## Configuration

Settings are automatically saved to `~/.photo-gallery/db.json` including:
- Source folders
- Target folder for albums
- Maximum images to display

## Tech Stack

- **Electron** - Desktop app framework
- **React** - UI framework
- **TypeScript** - Type safety
- **Vite** - Fast build tool

## Project Structure

```
src/
├── main/              # Electron main process
│   ├── main.ts       # App entry, IPC handlers
│   └── preload.ts    # Preload script for IPC
└── renderer/          # React app
    ├── components/    # React components
    ├── App.tsx       # Main app component
    └── types.ts      # TypeScript types
```