WEB-FEATURES

Inventory of deob2 web verified from source files.
Files are mc-mobile-ui.js preset.js mc-movetransform.js chunk.js ffmpeg-export-v2.js server.cjs index.html.
Counts from docs are catalog 282 and index 720.
Rust tabs are 9 from tabs.rs and panels mod.rs.

PANES
Panes are proyek media audio layer ekspor.
Simple mode is media audio text.
Stage has transport seek timeLabel loop zoom debug busy dropHint.
TimelineDock has ruler tracks playhead tl groups bm zoom fit.
Scene tree has breadcrumb up list.
Dialogs are settingsDlg export sheet progress preview lightbox mediaPicker audioProblem layerXml.
Settings rows are quality fpsTarget fpsCustom autoQuality fxToggle debugMode2 engineRows expRows expCats shortcutRows perfLabel log.

ADD
openAddPopup closeAddPopup renderAddShapes renderAddMedia renderAddAudio renderAddObjects.
addShapeLayer addTextLayer addAudioLayer plus null camera empty group.
Quick add is freehand vector drawing text.
Rust has no add layer popup yet.

INSPECTOR
openSubpanel closeSubpanel is the router.
renderBlendingOpacity with opacity slider and blend list.
renderColorFill with view solid linear radial media intrinsic sections.
renderBorderShadow with stroke width cap join start end plus border list plus shadow list.
renderMoveTransform is numeric panel, gizmo lives in mc-movetransform.js.
renderCameraOptions with perspective parallel angle zoom focus blur fog.
renderSpeedControl with retime extend reduce slider.
renderEffects renderEffectInspector openMobileEffectPicker syncLayerFx.
Rust splits this into Properties read only plus EffectControls scalar bool color only.

MOVE TRANSFORM
openMoveTransform closeMoveTransform initAmMoveTransform.
Tabs are move rotate scale skew pivot.
Pad drag wheel drag corner handles center readout.
Props are location xyz size link scale rotate skew anchor pivot.
Helpers are getCurLayer getLayerMatrix getActiveProp setPropValue commitTransformChange resetCurrentTransform stepToKeyframe.
Rust Properties shows values only, no gizmo drag no numeric edit.

KEYFRAME CURVE
openAnimationCurvePanel closeAnimationCurvePanel initAnimationCurveEditor renderCurveCanvas.
Helpers are getActiveCurveInterval getActiveTargetParamId resolveCurveKeyable setCurveEasingOnKeyable parseCurveToken.
Types are Bezier Bounce Steps Custom plus 4 slots plus reverse prev next add remove.
Easing in preset.js covers linear ease cubicBezier double bezier steps random elastic bounce cyclic oscillate repeat sawtooth hold flex.
Rust has no curve editor, eval only.

TEXT
openTextEditor closeTextEditor openTextPopup.
Edits are font size align color letter spacing line spacing.
Helpers are applyFont applyFontSize applyTextAlign applyTextColor ensureGoogleFont populateFontBrowserGrid populateMiniFontList.
Rust has no text edit or font browser.

LIVESHAPE
openLiveShape closeLiveShape renderLiveShapeSettings.
Helpers are getShapeDef getShapeParam setShapeParam getShapeKeyable defaultPointsForLayer hasShapeKfAtPlayhead toggleShapeKf.
Rust has no live shape handles.

EDIT POINTS DRAWING
openEditPoints closeEditPoints overlay init remove renderCanvasOverlay applyPointsToLayer.
Helpers are commandsToPoints pointsToCommands pointsToSmoothCommands computePathBounds addPt rdpPoints.
Modes are keyframe vs points, tools add delete open close curved sharp.
Drawing has openDrawingMode closeDrawingMode init canvas resize remove renderAllStrokesToCanvas drawSingleStroke eraseStrokesNear finishDrawingAndCommit draw sceneToScreen screenToScene undo redo.
Tools are pen brush filled eraser color width.
Rust has neither.

CAMERA
renderCameraOptions commitCamera hasCameraLayerInScene toggleCameraView drawFrustumCanvas createRotateView.
Rust Composition has no camera options.

AUDIO
renderAudioVolume applyVolume calcDb.
Helpers are getTrackBlobOrUrl createSynthesizedAudioBlob decodeAudioPeaks renderMeter initLevelMeterView stopAudioPreview.
UI is gainSlider 0-500 percent mute dB kf add remove at playhead.
Browser has rate rateAuto pitchKeep offset videoAudioMute urlTiktok urlDriveAudio syncState audioProblemDlg.
Rust Audio tab has gain mute kf only, no waveform VU playback rate pitch extract fade.

EFFECTS
loadEffectCatalog with search category tag detail favorites recent.
Param widgets are slider spinner selector switch color point xyz orient string texture section tip choice hue disc.
Categories are 12 distort color procedural blur 3d transform drawing matte opacity repeat text other.
Rust Effects tab has search category apply as EffectInstance.
Rust EffectControls has scalar bool color only.
Missing are point xyz texture widgets delete reorder favorites.

TIMELINE EDIT
Helpers are bindTimelineWheelZoom bindTracksCtx cloneLayerSafe duplicateLayer deleteLayer.
Rows show thumbnail waveform label keyframes trimGrip eye checkmark mask mark.
Ops are trim left right split multi trim move expand align distribute group group mask group exclude delete copy paste style parent overflow.
Bookmark has toggleBookmarkAtPlayhead prev next here.
Rust Timeline has select toggle trimIn trimOut ruler keys lanes playhead zoom only.
Missing are split duplicate copy paste align distribute group mask waveform eye.

PROJECT
openProjectById openNewProjectModal loadHomeProjects setupHomeScreen.
Detect helpers are detectProjectAspect detectProjectBgKey detectProjectResLevel.
Inputs are impXml impPick impReset urlMc urlAmGo urlDrive handleImportLink sMotionCraftInput sMediaStrip sFillAll sTextStrip.
Settings are aspect 16-9 9-16 4-5 1-1 4-3 custom res width height link fps background precompose fixed dynamic retime blank freeze loop stretch.
Group settings are width height bg precompose retiming.
Presets are save apply delete rename share link QR import, 237 effectpreset plus element browser.
Rust Project tab is Open Close info Title Size Export Duration FPS Layers Media Bookmarks path only.

MEDIA
mediaRows slotCount galleryCount impPhoto photoGallery scale sizeScale debugModeToggle.
Rust Media tab is read only Name Type Size Duration grid.

EXPORT
openExportSheet showExportProgressModal showExportPreviewModal.
Controls are expRes 270 to 4320 plus same expFps 24 30 60 custom expCodec h264 h265 expBitrate expAudioSr expStartSec expEndSec expStart expCancel expBar expStats expResult.
Callbacks are onProgress onComplete onError onCancelled onReady.
Presets are Aman Cepat Ekstrem Profil plus copy reset.
Outputs are MP4 GIF PNG JPEG sequence current frame ZIP XML embedded workflow template cloud link QR image WEBP with watermark top bottom remove.
Rust RenderQueue has res fps custom quality codec queue flag only, encoder pending.

SERVER
Routes are api projects list, api project id meta, scene xml, unlock, save, delete, upload raw, api effect-xml, api effect-bin, api project-xml, api drive-xml.
Proxy target is remote host for motioncraft motioncraft link drive.
Rust drops server, local file open only.

ENGINE
preset.js is scene graph XML MCFX parse WebGL renderer keyframe eval.
Parsers are parseNumberList parseHexColor parseEffectXml parseAmfxBinary.
Math covers lerp smoothstep cubicBezier elastic cyclic bounce step elasticStep random simplexNoise triangleWave chacha.
Objects are scene media bookmark audio shape text null transform kf effect property blend multiply screen overlay add soft hard darken lighten color dodge burn diff exclusion hue saturation color luminosity gradient linear radial border path strokes shadow focusBlur fog svg path.
chunk.js builds GLSL preamble uniforms vertex fragment blit transform, precision pick, reserved rename, buffer texture rewrite, script compile.
ffmpeg-export-v2.js is WASM loader with fallback and progress.
Rust mc-core keeps scene xml color easing, mc-render is tiny-skia software raster with image cosmic-text, mc-cli is headless.

GAPS TOP
Import motioncraft link missing.
Add layer missing.
Gizmo drag edit missing.
Curve editor missing.
Full inspector edit missing.
Text font missing.
Drawing editpoints liveshape missing.
Camera options missing.
Speed retime missing.
Copy paste parent align distribute group mask missing.
Waveform VU playback missing.
Encoder output missing.
