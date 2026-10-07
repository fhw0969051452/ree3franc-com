# Project architecture rules

- Store uploaded brand artwork through Lovable Assets and import its pointer in the interface, so large media stays outside the repository.
- Version browser and installed-app icon URLs whenever brand imagery changes, so cached devices receive the new identity.
- Keep the shared Footer mounted outside routed pages so its floating banner video continues playing across navigation.
- Use LocaleContext and static UI dictionaries for instant interface localization without paid translation services or reloads.
- Scope custom background images and slideshow selections by locale so changing one language never changes another language's visual rotation.
- Render image and video media through the shared 3D carousel so rotating reels behave consistently across catalog pages.
- Keep the unified Hub on a continuous render loop while visible, with bounded automatic recovery from stalls, because camera controls and animated announcements must remain responsive.
- Keep upcoming-card text preferences browser-local and apply semantic CSS palette tokens through a scoped wrapper so visitor choices require no service and do not recolor other pages.
- Render border artwork as a single viewport-clipped, pointer-transparent image behind the slideshow, covering the inset frame on landscape screens and contained on portrait screens, with minimal horizontal travel and no fill duplicate; fit foreground frames to the actual contained image and use shared token-based interior frames to prevent letterboxed borders; portal only the explicitly selected foreground mode and external controls.
