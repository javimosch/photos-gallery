# Review of Starred Photos & Google Photos Sync Feature Plan

## Overall Assessment
The plan for "Starred Photos & Google Photos Sync" is comprehensive and well-structured, covering data, UI, authentication, and synchronization aspects. It breaks down a complex feature into manageable phases. However, several critical details need further elaboration to ensure a robust and maintainable implementation.

## Key Challenges and Recommendations

### Phase 1: Starred Photos Infrastructure

1.  **Data Layer: `starred` property vs. separate storage:**
    *   **Challenge:** The plan mentions adding a `starred` property to `ImageData` in `src/renderer/types.ts` *and* creating a separate JSON file for starred photos storage. This duality can lead to data duplication and potential inconsistencies. If `ImageData` is primarily sourced from file system scans, and the starred status is managed separately, keeping them synchronized requires careful design.
    *   **Recommendation:** Clarify the authoritative source for starred status.
        *   Option A: `ImageData` objects from `scanImages` should *not* contain `starred`. The separate JSON file should store a list of paths (or unique identifiers) for starred images, which `StarredView` and other components would cross-reference.
        *   Option B: If `ImageData` *does* contain `starred`, then `save-starred-data` should directly update/retrieve the `ImageData` objects, and the separate JSON file would become the primary persistence for `ImageData` (not just starred status). This seems less likely given existing `scanImages` behavior.
    *   **Suggested modification to `src/renderer/types.ts` (if Option A chosen):** The `starred` property should be part of a separate data structure or managed via a `Set<string>` of paths in the renderer.

2.  **Data Layer: Starred Photo Storage Format:**
    *   **Challenge:** The format of the "JSON file in user data directory" for starred photos is not specified.
    *   **Recommendation:** Define the schema for this JSON file. For instance, it could be `{"starredImagePaths": ["/path/to/img1.jpg", "/path/to/img2.png"]}`. This directly impacts the implementation of `toggle-starred` and `get-starred-images` IPC handlers.

3.  **UI Components: `VirtualImageGrid.tsx`:**
    *   **Challenge:** `VirtualImageGrid.tsx` is mentioned as a file to modify and use, but its content and existence were not provided.
    *   **Recommendation:** Ensure this component exists and is robust for large datasets, as it's crucial for performance in the `StarredView`. Add it to the chat if it's a new file, or confirm its location if existing.

4.  **State Management: `App.tsx`:**
    *   **Challenge:** Tracking *all* starred images in `App.tsx` state could lead to performance issues or increased memory usage if the number of starred images becomes very large.
    *   **Recommendation:** Consider storing only the paths of starred images in `App.tsx` (e.g., `Set<string>`) and fetching full `ImageData` objects for the `StarredView` on demand, possibly through an IPC call that filters the main `images` state or directly reads from the starred storage.

### Phase 2: Google Photos Authentication

1.  **Token Storage Security:**
    *   **Challenge:** The plan emphasizes secure storage but doesn't detail the mechanism.
    *   **Recommendation:** Explicitly state the use of `electron-store` with encryption (if applicable) or OS-level keychain services for storing OAuth tokens and refresh tokens. This is a critical security implementation detail.

### Phase 3: Google Photos Upload

1.  **Rate Limits Handling:**
    *   **Challenge:** Handling Google Photos API rate limits is mentioned but without a concrete strategy.
    *   **Recommendation:** Detail the strategy for rate limit management, e.g., using a library that includes exponential backoff, monitoring response headers, or implementing a token bucket algorithm.

2.  **Pause/Resume Semantics:**
    *   **Challenge:** The definitions for pause (finish current, then stop) and resume (continue from last completed) are clear but lack implementation specifics for tracking.
    *   **Recommendation:** Define how "last completed" is tracked persistently (e.g., in a sync state file). This includes how partial uploads are handled, especially if a process is interrupted unexpectedly. The `GooglePhotosSyncer` class should have a clear internal state machine to manage these transitions.

3.  **Sync State Persistence: "Failed uploads for retry":**
    *   **Challenge:** Storing failed uploads for retry needs a robust approach.
    *   **Recommendation:** Define a retry policy (e.g., max retries, exponential backoff). Consider how to handle items that persistently fail (e.g., source file corrupted, invalid format), possibly by moving them to an "errors" list that requires user intervention.

### Phase 5: Persistence & Error Handling

1.  **Edge Cases: "Handle unstaring during sync":**
    *   **Challenge:** The behavior if an image is unstared mid-sync is not defined.
    *   **Recommendation:** Clearly define the expected behavior. For example:
        *   If an upload is in progress, allow it to complete, but do not record it as "successfully synced" or mark it for Google Photos removal later.
        *   Immediately cancel the upload if feasible.

2.  **Edge Cases: "Handle app restart during sync":**
    *   **Challenge:** Recovering sync state after an unexpected app restart is complex.
    *   **Recommendation:** The `sync-state-storage` (Phase 5.1) should include sufficient information to reconstruct the sync progress (e.g., list of completed images, list of pending images, current batch being processed). The `GooglePhotosSyncer` should have a recovery method that can load this state and resume.

3.  **Edge Cases: "Prevent duplicate uploads":**
    *   **Challenge:** Preventing duplicate uploads is crucial for data integrity.
    *   **Recommendation:** Define a method for uniquely identifying images uploaded to Google Photos. This could involve storing Google Photos media item IDs linked to local file paths or hashes in the sync state, or using Google Photos' API capabilities to check for existing uploads based on file attributes (like filename + size).

4.  **Edge Cases: "Handle large file sizes (compression option?)":**
    *   **Challenge:** This is presented as a question, indicating an unresolved requirement.
    *   **Recommendation:** Decide on a clear strategy for large files. If compression is desired, outline how it will be implemented (e.g., in `src/main/google-photos-sync.ts` before upload) and if it's user-configurable. If not, state the maximum supported file size or advise that very large files might fail or be slow.

## Conclusion
The plan provides an excellent foundation. Addressing the detailed points above, particularly around data consistency for starred items, persistent sync state management, and clear error/edge-case handling, will significantly strengthen the implementation and user experience.
