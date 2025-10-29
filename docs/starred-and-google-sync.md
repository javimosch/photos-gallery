# Starred Photos & Google Photos Sync Feature Plan

## Overview
Implement a starring system for photos with a dedicated view and Google Photos sync capability with progress tracking and pause/resume functionality.

## Phase 1: Starred Photos Infrastructure

### 1.1 Data Layer
- Add `starred` property to `ImageData` type in `src/renderer/types.ts`
- Create starred photos storage (JSON file in user data directory)
- Add IPC handlers in `src/main/main.ts` for:
  - `toggle-starred`: Toggle star status
  - `get-starred-images`: Retrieve all starred images
  - `save-starred-data`: Persist starred data

### 1.2 UI Components
- Add star button overlay to image items in:
  - `ImageGrid.tsx`
  - `VirtualImageGrid.tsx` 
  - `Albums.tsx`
- Create `StarredView.tsx` component:
  - Filter and display only starred images
  - Use VirtualImageGrid for performance
  - Show count of starred images
- Add "Starred" navigation option in main app navigation

### 1.3 State Management
- Track starred images in App.tsx state
- Pass starred status to all image display components
- Implement star toggle handler

## Phase 2: Google Photos Authentication

### 2.1 Setup Google OAuth
- Install dependencies:
  ```bash
  npm install googleapis google-auth-library
  ```
- Register app in Google Cloud Console
- Configure OAuth 2.0 credentials
- Store credentials securely

### 2.2 Auth Implementation
- Create `src/main/google-auth.ts`:
  - OAuth2 flow implementation
  - Token storage/retrieval
  - Token refresh logic
- Add IPC handlers:
  - `google-auth-start`: Initiate OAuth flow
  - `google-auth-check`: Check auth status
  - `google-auth-logout`: Clear credentials

### 2.3 Auth UI
- Create `GoogleAuthPanel.tsx`:
  - "Connect Google Account" button
  - Display connected account info
  - Logout option
- Add to Configuration component or create dedicated settings area

## Phase 3: Google Photos Upload

### 3.1 Upload Service
- Create `src/main/google-photos-sync.ts`:
  ```typescript
  interface SyncProgress {
    total: number;
    completed: number;
    current: string;
    status: 'idle' | 'syncing' | 'paused' | 'error';
    errors: Array<{path: string, error: string}>;
  }
  
  class GooglePhotosSyncer {
    // Upload single image with retry logic
    // Batch upload queue management
    // Progress tracking
    // Pause/resume state
  }
  ```

### 3.2 Upload Logic
- Read file as buffer
- Upload to Google Photos API
- Handle rate limits and retries
- Track upload state per image
- Support pause (finish current upload, then stop)
- Support resume (continue from last completed)

### 3.3 IPC Handlers
- `start-google-sync`: Begin syncing starred photos
- `pause-google-sync`: Pause sync (finish current)
- `resume-google-sync`: Resume paused sync
- `get-sync-progress`: Get current progress
- `sync-progress-update`: Send progress events to renderer

## Phase 4: Sync UI

### 4.1 Sync Progress Component
- Create `GoogleSyncProgress.tsx`:
  - Progress bar showing completed/total
  - Current file being uploaded
  - Pause/Resume button (disabled during current upload completion)
  - Error list (expandable)
  - Success message on completion

### 4.2 Sync Controls
- Add "Sync to Google Photos" button in StarredView
- Show sync status badge
- Display last sync time
- Option to sync only new starred photos vs all

### 4.3 Progress Tracking
- Use IPC events for real-time updates
- Update UI reactively as uploads complete
- Show estimated time remaining
- Handle pause state UI changes

## Phase 5: Persistence & Error Handling

### 5.1 Sync State Storage
- Store sync history in user data:
  - Last sync timestamp
  - Successfully synced image paths
  - Failed uploads for retry
- Enable incremental sync (only new starred photos)

### 5.2 Error Handling
- Network errors: Retry with exponential backoff
- Auth errors: Prompt re-authentication
- API errors: Log and skip, continue with next
- Quota errors: Pause and notify user

### 5.3 Edge Cases
- Handle unstaring during sync
- Handle app restart during sync
- Prevent duplicate uploads
- Handle large file sizes (compression option?)

## Implementation Order

1. **Start**: Starred photos data layer & storage
2. Star UI buttons in existing components
3. StarredView component
4. Google OAuth setup & auth UI
5. Basic upload service (single image)
6. Progress tracking infrastructure
7. Sync UI component
8. Pause/resume functionality
9. Error handling & retry logic
10. Sync state persistence
11. Testing & edge cases

## Files to Create
- `src/renderer/components/StarredView.tsx`
- `src/renderer/components/StarredView.css`
- `src/renderer/components/GoogleAuthPanel.tsx`
- `src/renderer/components/GoogleAuthPanel.css`
- `src/renderer/components/GoogleSyncProgress.tsx`
- `src/renderer/components/GoogleSyncProgress.css`
- `src/main/google-auth.ts`
- `src/main/google-photos-sync.ts`
- `docs/GOOGLE_SETUP.md` (OAuth setup instructions)

## Files to Modify
- `src/renderer/types.ts` - Add starred property
- `src/main/main.ts` - Add IPC handlers
- `src/renderer/App.tsx` - Add routing & state
- `src/renderer/components/ImageGrid.tsx` - Add star button
- `src/renderer/components/VirtualImageGrid.tsx` - Add star button
- `src/renderer/components/Albums.tsx` - Add star button
- `package.json` - Add googleapis dependencies

## Key Considerations

- **Performance**: Use VirtualImageGrid for starred view
- **Security**: Store OAuth tokens securely (electron-store with encryption)
- **UX**: Clear feedback during sync with pause finishing current upload
- **Reliability**: Implement proper error recovery and retry logic
- **Privacy**: Make Google auth optional, app works without it