export {
  ArbitrationRequestSchema,
  ArbitrationResultSchema,
  CanonArbitrationAIOutputSchema,
} from './canonArbitration.js';
export type { ArbitrationResult } from './canonArbitration.js';

export {
  ProductFormArbitrationRequestSchema,
  ProductFormArbitrationAIOutputSchema,
  ProductFormProposalSchema,
} from './productFormArbitration.js';
export type {
  ProductFormArbitrationRequest,
  ProductFormProposal,
} from './productFormArbitration.js';

export { EmbedTextInputSchema, EmbedTextOutputSchema } from './embedTextInput.js';
export {
  IdentifyEquipmentAIOutputSchema,
  IdentifyEquipmentInputSchema,
} from './identifyEquipment.js';
export { ParseEntryAIOutputSchema, ParseEntryInputSchema } from './parseEntry.js';
export type { ParseEntryInput } from './parseEntry.js';
export {
  PopulateEquipmentEntryAIOutputSchema,
  PopulateEquipmentEntryInputSchema,
} from './populateEquipmentEntry.js';
export {
  MatchOrCreateCanonInputSchema,
  MatchOrCreateCanonOutputSchema,
} from './matchOrCreateCanonInput.js';
export type { MatchOrCreateCanonOutput } from './matchOrCreateCanonInput.js';
// Browser→CF trace-continuity wire envelopes (issue #362): the base callable
// input + an optional, named, typed `traceparent` transport field. The CF
// entrypoint validates these, strips `traceparent`, and passes the pure domain
// input to the flow — flows never consume the field (domain purity).
export {
  MatchOrCreateCanonWireInputSchema,
  CanonicaliseRecipeIngredientsWireInputSchema,
  AuthorRecipeWireInputSchema,
  ExtractRecipeFromUrlWireInputSchema,
  ExtractRecipeFromPhotoWireInputSchema,
  IdentifyEquipmentWireInputSchema,
  PopulateEquipmentEntryWireInputSchema,
  RefreshWeatherForecastWireInputSchema,
  DescribeRecipeSceneWireInputSchema,
} from './traceContextWire.js';
export { WeatherForecastSchema, OpenMeteoForecastResponseSchema } from './weatherForecast.js';
export type {
  WeatherDaySummary,
  WeatherForecast,
  RefreshWeatherForecastInput,
  OpenMeteoForecastResponse,
} from './weatherForecast.js';

export {
  CanonicaliseRecipeIngredientsInputSchema,
  CanonicaliseRecipeIngredientsItemSchema,
  CanonicaliseRecipeIngredientsOutputSchema,
  CanonicaliseRecipeIngredientsResultsSchema,
  CanonicaliseRecipeIngredientsEnvelopeSchema,
} from './canonicaliseRecipeIngredientsInput.js';
export type {
  CanonicaliseRecipeIngredientsInput,
  CanonicaliseRecipeIngredientsEnvelope,
} from './canonicaliseRecipeIngredientsInput.js';

export { PersistenceOutcomeSchema } from './persistenceOutcome.js';
export {
  AuthoredRecipeEnvelopeSchema,
  AuthoredRecipeOutputSchema,
  ReportPersistenceSchema,
} from './authoredRecipeEnvelope.js';
export type { AuthoredRecipeEnvelope } from './authoredRecipeEnvelope.js';
export type { PersistenceOutcome } from './persistenceOutcome.js';

export { RegenerateCanonIconInputSchema } from './regenerateCanonIcon.js';
export { RegenerateProductFormIconInputSchema } from './regenerateProductFormIcon.js';
export { RegenerateRecipeImageInputSchema } from './regenerateRecipeImage.js';
export { RedoRecipeKitInputSchema } from './redoRecipeKit.js';
// Your own picture in place of a generated pictogram (issue #892). Recipe heroes
// keep their own upload above — a 3:2 hero and a 128px square are two pipelines.
export { SetIconUploadInputSchema } from './setIconUpload.js';
export type { IconUploadFamily, SetIconUploadInput } from './setIconUpload.js';

// The prompt behind any generated picture (issue #892) — re-derived on demand
// from the document by the same builders the generators use, never persisted.
export {
  IMAGE_PROMPT_FAMILIES,
  GetImagePromptInputSchema,
  GetImagePromptResultSchema,
} from './getImagePrompt.js';
export type {
  ImagePromptFamily,
  GetImagePromptInput,
  GetImagePromptResult,
} from './getImagePrompt.js';

export { SetRecipeImageUploadInputSchema } from './setRecipeImageUpload.js';
// The observation photo (issue #812, phase 4) — the same shape one level deeper:
// two ids, because the object lives at `batch-images/{batchId}/{observationId}`.
export { SetObservationImageUploadInputSchema } from './setObservationImageUpload.js';
export type { SetObservationImageUploadInput } from './setObservationImageUpload.js';

export { CanonItemSchema } from './canonItem.js';
export type { CanonItemDoc } from './canonItem.js';

export { ProductFormSchema } from './productForm.js';
export type { ProductFormDoc, ProductFormYieldDoc } from './productForm.js';

export { CanonEmbeddingSchema } from './canonEmbedding.js';
export { AislesDocumentSchema } from './aislesDocument.js';
export type { AisleDoc } from './aislesDocument.js';
export { CanonPurchaseCountsSchema } from './canonPurchaseCounts.js';
export type { CanonPurchaseCountsDoc } from './canonPurchaseCounts.js';

export {
  AccessorySchema,
  EquipmentItemSchema,
  EquipmentManifestSchema,
  EquipmentKindSchema,
  EquipmentControlSchema,
  EquipmentHumidityPrecisionSchema,
  EquipmentHumiditySchema,
  EquipmentStandingSettingSchema,
  EquipmentEnvironmentSchema,
  BorrowedPictureSchema,
  EQUIPMENT_MANIFEST_COLLECTION,
  EQUIPMENT_MANIFEST_DOC_ID,
} from './equipmentManifest.js';
export type { EquipmentItemDoc, AccessoryDoc, EquipmentManifestDoc } from './equipmentManifest.js';
export type {
  EquipmentKind,
  EquipmentControl,
  EquipmentHumidityDoc,
  EquipmentStandingSettingDoc,
  EquipmentEnvironmentDoc,
  BorrowedPictureDoc,
} from './equipmentManifest.js';

// The household's freezers and shelves (issue #1682, epic #795).
export {
  FreezerSchema,
  FreezerConfigSchema,
  FREEZER_CONFIG_COLLECTION,
  FREEZER_CONFIG_DOC_ID,
  DEFAULT_FREEZER_CONTAINERS,
} from './freezerConfig.js';
export type { FreezerDoc, FreezerConfigDoc } from './freezerConfig.js';
// What is in the freezers, one document per bag number (issue #1684).
export {
  FreezerItemSchema,
  PackWeightSchema,
  FREEZER_ITEMS_COLLECTION,
  freezerItemDocId,
} from './freezerItem.js';
export type { FreezerItemDoc, PackWeightDoc } from './freezerItem.js';
// Packs promised out of the freezer, until somebody gets them out (issue #1685).
export { DefrostSchema, DEFROSTS_COLLECTION, defrostDocId } from './defrost.js';
export type { DefrostDoc } from './defrost.js';

export {
  EquipmentIconSchema,
  DrawEquipmentIconInputSchema,
  AuthorEntryIconBriefInputSchema,
  EQUIPMENT_ICONS_COLLECTION,
} from './equipmentIcon.js';
export type {
  EquipmentIconDoc,
  DrawEquipmentIconInput,
  AuthorEntryIconBriefInput,
} from './equipmentIcon.js';

export { ShoppingListSchema } from './shoppingList.js';
export type { ShoppingListDoc } from './shoppingList.js';
export { ShoppingListItemSchema, SourceRefSchema, FormDemandSchema } from './shoppingListItem.js';
export type { ShoppingListItemDoc, SourceRefDoc, FormDemandDoc } from './shoppingListItem.js';
export { ShoppingListsConfigSchema } from './shoppingListsConfig.js';
export type { ShoppingListsConfigDoc } from './shoppingListsConfig.js';
export { ShoppingDaySchema } from './shoppingDay.js';
export type { ShoppingSlot, ShoppingDayDoc } from './shoppingDay.js';

export { KitchenMemorySchema, KITCHEN_MEMORY_COLLECTION } from './kitchenMemory.js';
export type { KitchenMemoryDoc } from './kitchenMemory.js';

// The library (epic #1372) — the kitchen facts that are not recipes. A SIBLING of
// kitchen memories above, not a widening of them: a memory is one line injected
// into every chef turn, a page is a reference document read on demand.
export {
  LibraryPageSchema,
  LibraryPageRevisionSchema,
  LIBRARY_PAGE_COLLECTION,
  LIBRARY_PAGE_BODY_MAX,
  LIBRARY_PAGE_TITLE_MAX,
  LIBRARY_PAGE_REVISION_CAP,
  pushRevision,
} from './libraryPage.js';
export type { LibraryPageDoc, LibraryPageRevisionDoc } from './libraryPage.js';
// The laid-out parts of a library page (issue #1663): `salt-<kind>` fenced YAML
// inside `body`, so the page document itself is unchanged. Colour is a tone,
// never a value.
export {
  LIBRARY_BLOCK_FENCE_PREFIX,
  LIBRARY_BLOCK_KINDS,
  LIBRARY_TONES,
  LIBRARY_CHART_ITEM_CAP,
  LIBRARY_CHART_TYPES,
  LIBRARY_FLOW_NODE_CAP,
  LIBRARY_FLOW_WIDTH_CAP,
  LIBRARY_RANGE_ROW_CAP,
  LIBRARY_SHAPES_CAP,
  LIBRARY_SHAPE_PROFILES,
  LIBRARY_SHAPE_UNITS,
  LIBRARY_STEPS_CAP,
  LIBRARY_TIMELINE_UNITS,
  LibraryCalloutBlockSchema,
  LibraryCardsBlockSchema,
  LibraryChartBlockSchema,
  LibraryFlowBlockSchema,
  LibraryRangeBlockSchema,
  LibraryShapesBlockSchema,
  LibraryStatsBlockSchema,
  LibraryStepsBlockSchema,
  LibraryTimelineBlockSchema,
  LibraryToneSchema,
  libraryDayNumber,
  parseLibraryBlock,
} from './libraryBlocks.js';
export type {
  LibraryBlock,
  LibraryBlockKind,
  LibraryBlockParse,
  LibraryCalloutBlock,
  LibraryCardsBlock,
  LibraryChartBlock,
  LibraryFigure,
  LibraryFlowBlock,
  LibraryRangeBlock,
  LibraryShapesBlock,
  LibraryStatsBlock,
  LibraryStepsBlock,
  LibraryTimelineBlock,
  LibraryTimelineUnit,
  LibraryTone,
} from './libraryBlocks.js';
export { layoutLibraryFlow } from './libraryFlowLayout.js';
export type {
  LibraryFlowLayout,
  LibraryFlowLink,
  LibraryFlowRow,
  LibraryFlowSlot,
} from './libraryFlowLayout.js';

// Generic kitchen tools (issue #882) — the curated pictogram vocabulary that a
// recipe's or a plan's WORDS are resolved against at display time. Nothing stores
// one of these ids, which is what makes the list free to grow.
export { KitchenToolSchema, KITCHEN_TOOLS_COLLECTION } from './kitchenTool.js';
export type { KitchenToolDoc } from './kitchenTool.js';
export {
  PROPOSE_KITCHEN_TOOLS_TIMEOUT_SECONDS,
  PROPOSE_KITCHEN_TOOLS_CLIENT_TIMEOUT_MS,
  ProposeKitchenToolsInputSchema,
  ProposeKitchenToolsAIOutputSchema,
  ProposeKitchenToolsOutputSchema,
  KitchenToolProposalAISchema,
  KitchenToolProposalSchema,
  KITCHEN_TOOL_PROPOSAL_KINDS,
} from './proposeKitchenTools.js';
export type {
  ProposeKitchenToolsInput,
  ProposeKitchenToolsOutput,
  KitchenToolProposal,
  KitchenToolProposalAI,
} from './proposeKitchenTools.js';

export { DevSettingsSchema } from './devSettings.js';
export type { DevSettingsDoc } from './devSettings.js';

export {
  AppSettingsSchema,
  parseNominatimResponse,
  parseNominatimReverse,
  AI_MODEL_DEFAULTS,
  AI_MODEL_ROLES,
  AI_FLOW_ROLES,
  AI_FLOW_IDS,
} from './appSettings.js';
export type {
  AppSettings,
  HomeLocation,
  GeocodingResult,
  AiModelRole,
  AiFlowId,
} from './appSettings.js';

export { MemberSchema } from './member.js';
export type { MemberDoc } from './member.js';
export { MealPlanConfigSchema } from './mealPlanConfig.js';
export type { MealPlanConfigDoc } from './mealPlanConfig.js';
export { MealPlanTemplateSchema } from './mealPlanTemplate.js';
export type { MealPlanTemplateDoc } from './mealPlanTemplate.js';
export { MealPlanWeekSchema } from './mealPlanWeek.js';
export type { MealPlanWeekDoc } from './mealPlanWeek.js';
export type { WeekdayDoc, AttendeeDoc, MealPlanDayDoc } from './mealPlanDay.js';
export {
  ParseRecipeIngredientsInputSchema,
  ParseRecipeIngredientsAIOutputSchema,
  ParseRecipeIngredientsOutputSchema,
} from './parseRecipeIngredients.js';
export { MessageSchema, ChatSessionSchema } from './chatSession.js';
export type { ChatSessionDoc } from './chatSession.js';

export { CookSessionSchema } from './cookSession.js';
export type { CookActiveTimerDoc, CookSessionDoc } from './cookSession.js';

export { KitchenTimersSchema, KitchenTimerOriginSchema } from './kitchenTimer.js';
export type { KitchenTimerDoc, KitchenTimersDoc, KitchenTimerOrigin } from './kitchenTimer.js';

// Guided plan (issue #751) — the per-recipe prep list + step notes, stored in
// its own family-shared collection and deliberately NOT on RecipeSchema.
export {
  GuidedPlanSchema,
  GenerateGuidedPlanInputSchema,
  GenerateGuidedPlanAIOutputSchema,
  GenerateGuidedPlanOutputSchema,
} from './guidedPlan.js';
export type {
  GuidedCheckInDoc,
  GuidedPrepEntryDoc,
  GuidedStepNoteDoc,
  GuidedPlanDoc,
  GenerateGuidedPlanInput,
  GenerateGuidedPlanOutput,
} from './guidedPlan.js';

export { EmailOtpRequestSchema, EmailOtpVerifySchema, PendingEmailOtpSchema } from './emailOtp.js';
export type { PendingEmailOtp } from './emailOtp.js';

export { PushSubscriptionSchema } from './pushSubscription.js';
export type { PushSubscriptionDoc } from './pushSubscription.js';

export { ChefChatInputSchema, ChefChatOutputSchema } from './chefChat.js';
export type { ChefChatInput } from './chefChat.js';

// findRecipes (issue #840) — the chef's library-search tool. The `.describe()`
// strings on the input schema are PROMPT TEXT the model reads every turn, not
// documentation; see the header.
export {
  FindRecipesInputSchema,
  FindRecipesMatchSchema,
  FindRecipesOutputSchema,
  RecipeSearchProjectionSchema,
  RECIPE_SEARCH_PROJECTION_FIELDS,
  CanonSearchProjectionSchema,
  CANON_SEARCH_PROJECTION_FIELDS,
} from './findRecipes.js';
export type { FindRecipesInput, FindRecipesOutput, RecipeSearchProjection } from './findRecipes.js';

// readRecipe (issue #840, phase 2) — the chef's second and last tool. Its
// rendering is `readRecipeContext`'s, so there is no projection schema here: a
// read is the case that legitimately pays for the whole document.
export { ReadRecipeInputSchema, ReadRecipeOutputSchema } from './readRecipe.js';
export type { ReadRecipeInput, ReadRecipeOutput } from './readRecipe.js';

// readEquipmentDetail (issue #1373) — the chef's third tool, and the one the
// "TWO tools, and the whole surface" comment in chefChat.ts required a new issue
// for. READ-ONLY, permanently: see the comment at its declaration.
export {
  ReadEquipmentDetailInputSchema,
  ReadEquipmentDetailOutputSchema,
} from './readEquipmentDetail.js';
export type { ReadEquipmentDetailInput, ReadEquipmentDetailOutput } from './readEquipmentDetail.js';

// findKitchenNotes / readKitchenNote (issue #1377) — the chef's two-step read over
// the household's own written-down notes. The word in every `.describe()` is
// "note", never "library": the chef is already taught that "their library" means
// their saved RECIPES, and one word for two things is a collision for the model.
export {
  FindKitchenNotesInputSchema,
  KitchenNoteMatchSchema,
  FindKitchenNotesOutputSchema,
} from './findKitchenNotes.js';
export type { FindKitchenNotesInput, FindKitchenNotesOutput } from './findKitchenNotes.js';
export { ReadKitchenNoteInputSchema, ReadKitchenNoteOutputSchema } from './readKitchenNote.js';
export type { ReadKitchenNoteInput, ReadKitchenNoteOutput } from './readKitchenNote.js';

// writeKitchenNote (issue #1377, phase 2) — the one tool that WRITES a household
// document on the model's say-so. Permitted here and refused for equipment in
// #1373 for a reason the tool's own declaration records: a page has a visible
// revision history, so a wrong write is noticeable and reversible.
export { WriteKitchenNoteInputSchema, WriteKitchenNoteOutputSchema } from './writeKitchenNote.js';
export type { WriteKitchenNoteInput, WriteKitchenNoteOutput } from './writeKitchenNote.js';

// saveRecipe (issue #1480) — the tool that records that someone asked for this
// conversation to be saved as a recipe, and writes nothing. The save runs in the
// browser, through the one create implementation; read the header before
// reaching for a server-side write here.
export { SaveRecipeInputSchema, SaveRecipeOutputSchema } from './saveRecipe.js';
export type { SaveRecipeInput, SaveRecipeOutput } from './saveRecipe.js';

// identifyRecipeKit (issue #882) — "what do I need to get out?", inferred from the
// whole stored recipe. Labels are FREE TEXT on purpose; read the header before
// reaching for an enum over the drawn vocabulary.
export {
  IdentifyRecipeKitInputSchema,
  IdentifyRecipeKitAIEntrySchema,
  IdentifyRecipeKitAIOutputSchema,
  IdentifyRecipeKitOutputSchema,
} from './identifyRecipeKit.js';
export type { IdentifyRecipeKitInput, IdentifyRecipeKitAIEntry } from './identifyRecipeKit.js';

// estimateRecipeTimes (issue #952, phase 2) — "how long does this ACTUALLY take?",
// re-asked of a recipe already in the library against the definition phase 1 put
// in recipeFieldRules. It answers three numbers and touches nothing else.
export {
  EstimateRecipeTimesInputSchema,
  EstimateRecipeTimesAIOutputSchema,
  EstimateRecipeTimesOutputSchema,
} from './estimateRecipeTimes.js';
export type {
  EstimateRecipeTimesInput,
  EstimateRecipeTimesAIOutput,
  EstimateRecipeTimesOutput,
} from './estimateRecipeTimes.js';

export {
  DescribeRecipeSceneInputSchema,
  DescribeRecipeSceneOutputSchema,
} from './describeRecipeScene.js';
export type { DescribeRecipeSceneInput, DescribeRecipeSceneOutput } from './describeRecipeScene.js';

export {
  DescribeEquipmentSubjectInputSchema,
  DescribeEquipmentSubjectOutputSchema,
  EquipmentReferencePhotoSchema,
  EQUIPMENT_REFERENCE_PHOTO_MAX_BASE64_LENGTH,
} from './describeEquipmentSubject.js';
export type {
  DescribeEquipmentSubjectInput,
  DescribeEquipmentSubjectOutput,
  EquipmentReferencePhoto,
} from './describeEquipmentSubject.js';

export {
  AUTHOR_RECIPE_TIMEOUT_SECONDS,
  AUTHOR_RECIPE_CLIENT_TIMEOUT_MS,
  AUTHOR_RECIPE_AI_TIMEOUT_MS,
  AuthorRecipeInputSchema,
  AuthorRecipeOutputSchema,
  LibrarianOutputSchema,
} from './authorRecipe.js';
export {
  GenerateChatTitleInputSchema,
  GenerateChatTitleOutputSchema,
} from './generateChatTitle.js';
export type { GenerateChatTitleInput, GenerateChatTitleOutput } from './generateChatTitle.js';
export type { AuthorRecipeInput, LibrarianOutput } from './authorRecipe.js';

export {
  ExtractRecipeFromUrlInputSchema,
  ExtractRecipeAIOutputSchema,
  ExtractRecipeFromUrlOutputSchema,
  URL_IMPORT_FAILURE_CODES,
  URL_IMPORT_TIMEOUT_SECONDS,
} from './extractRecipeFromUrl.js';
export type {
  ExtractRecipeFromUrlInput,
  ExtractRecipeAIOutput,
  UrlImportFailureCode,
} from './extractRecipeFromUrl.js';

export {
  ExtractRecipeFromPhotoInputSchema,
  ExtractRecipeFromPhotoAIOutputSchema,
  ExtractRecipeFromPhotoOutputSchema,
  MAX_RECIPE_PAGE_PHOTOS,
  PHOTO_IMPORT_TIMEOUT_SECONDS,
  PHOTO_IMPORT_FAILURE_CODES,
} from './extractRecipeFromPhoto.js';
export type {
  ExtractRecipeFromPhotoInput,
  ExtractRecipeFromPhotoAIOutput,
  RecipePagePhoto,
  PhotoImportFailureCode,
} from './extractRecipeFromPhoto.js';

export { isImportError } from './importFailure.js';
export type { UrlImportFailure, PhotoImportFailure } from './importFailure.js';

export {
  CureCategorySchema,
  FermentCategorySchema,
  RecipeKindSchema,
  RecipePhaseSchema,
  RecipeSchema,
  // The ingredients array on its own. Exported for the one server-side reader
  // that folds canon matches onto an EXISTING recipe document and so validates
  // that field alone (issue #1434) — parsing the whole `RecipeSchema` there
  // would make an unrelated field's drift silently skip the fold.
  IngredientGroupSchema,
  RecipeKitEntrySchema,
  RecipeKitEquipmentLinkSchema,
  // The way-IN phase gate (issue #1122) — the librarian, both extractors and the
  // re-estimator constrain their `phases` output against these, and #1202's row
  // editor needs `MAX_RECIPE_PHASES` to cap "add a phase" against the same bound.
  AuthoredRecipePhasesSchema,
  MAX_RECIPE_PHASES,
} from './recipe.js';
export type {
  CureCategoryDoc,
  FermentCategoryDoc,
  RecipeKindDoc,
  QuantityDoc,
  IngredientDoc,
  IngredientGroupDoc,
  StepTimerDoc,
  StepDoc,
  RecipeSourceDoc,
  RecipeKitEquipmentLinkDoc,
  RecipeKitEntryDoc,
  RecipePhaseDoc,
  RecipeDoc,
} from './recipe.js';

// Formula module (issue #782) — composition as ratios against a declared basis.
// Written to `formulas/{recipeId}` since issue #806; the shape is unchanged from
// #782, which landed the schema alongside the pure arithmetic typed against it.
export {
  DoughAmountSchema,
  FormulaSchema,
  FormulaTargetSchema,
  // The 0–14 pH scale, in the one place it is written (#1442). Exported because the
  // screens that ask for a pH refuse it on the field, and they must refuse it against
  // this bound rather than a copy of it.
  PhSchema,
  SaltProductSchema,
} from './formula.js';
export type {
  DoughAmount,
  FormulaComponent,
  ReferenceYield,
  Formula,
  FormulaTarget,
  SaltProduct,
} from './formula.js';

// Process (issue #806, phase 2) — the ordered stages hanging off a formula, and
// the extraction flow that authors them. `active` vs `wait` is DEFINED in
// process.ts's field docs and repeated verbatim in the flow's prompt; read it
// before changing either.
export {
  ProcessStageKindSchema,
  StageDurationSchema,
  ExtractProcessStagesInputSchema,
  ExtractProcessStagesAIOutputSchema,
  ExtractProcessStagesOutputSchema,
  StageTemperatureSchema,
} from './process.js';
export type {
  ProcessStageKind,
  StageEnvironment,
  StageTemperature,
  StageDuration,
  ProcessStage,
  Process,
  ExtractProcessStagesInput,
  ExtractProcessStagesOutput,
} from './process.js';

// proposeSchedule (issue #812, phase 2) — the PROPOSAL tier. Restructures a
// formula's reference process to land at a target time and says why, in words. It
// emits NO timestamps and NO grams: `resolveSchedule` computes the clock and
// `solveFormula` computes the weights, and the leavening opinion crosses as a
// multiplicative factor rather than a number. The three timeout constants are
// shared with the CF and the callable wrapper so they cannot drift.
export {
  PROPOSE_SCHEDULE_TIMEOUT_SECONDS,
  PROPOSE_SCHEDULE_CLIENT_TIMEOUT_MS,
  PROPOSE_SCHEDULE_AI_TIMEOUT_MS,
  DEFAULT_QUIET_HOURS,
  ProposeScheduleInputSchema,
  ProposedStageSchema,
  ProposeScheduleAIOutputSchema,
  ProposeScheduleOutputSchema,
} from './proposeSchedule.js';
export type {
  QuietHours,
  ProposeScheduleInput,
  ProposedStage,
  ComponentAdjustment,
  ProposeScheduleOutput,
} from './proposeSchedule.js';

// Batch (issue #812, phase 1) — ONE RUN at `batches/{batchId}`, family-shared with
// a random id. Everything on it is FROZEN at start: resolved grams AND their
// labels, the resolved totals, and the resolved schedule. Read batch.ts's header
// before adding a field — the reason the document repeats what the recipe and the
// formula already say is the whole point of it.
export {
  BatchStateSchema,
  BatchSchema,
  BatchObservationSchema,
  StageSkipSchema,
  BatchStagePlaceSchema,
} from './batch.js';
export type {
  BatchQuantityDoc,
  BatchTotalsDoc,
  BatchStageDoc,
  BatchDoc,
  BatchObservationDoc,
  StageSkip,
  BatchStagePlace,
} from './batch.js';

// Background-enrichment failures (issue #1419) — the one place a job that gave up
// is written down where the app and the household can read it. Family-shared,
// server-written, client-readable; read `enrichmentFailure.ts`'s header before
// adding a kind, because the kind list is also the marker-copy list.
export {
  ENRICHMENT_FAILURES_COLLECTION,
  EnrichmentKindSchema,
  EnrichmentFailureReasonSchema,
  EnrichmentFailureSchema,
  enrichmentFailureId,
} from './enrichmentFailure.js';
export type {
  EnrichmentKind,
  EnrichmentFailureReason,
  EnrichmentFailureDoc,
} from './enrichmentFailure.js';
