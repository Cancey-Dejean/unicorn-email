// The design files rebuilt so far, by `<group>/<option>`. Add a group's files here and in
// `built.ts` as they are rebuilt (issue 112, step 2); the registry lists every group and option,
// built or not. Imported statically: the page that renders them is a Server Component, so the
// browser only downloads the client components of the one design on screen.
import type { ComponentType } from 'react';
import ChosenDirection from './01-overall-direction/chosen';
import WorkhorseInbox from './01-overall-direction/option-1';
import EditorialFeed from './01-overall-direction/option-2';
import ShowcaseInbox from './01-overall-direction/option-3';
import CompactRows from './02-inbox/option-1';
import TwoLineCards from './02-inbox/option-2';
import TableWithSheet from './02-inbox/option-3';
import TopBarReader from './03-reader/option-1';
import EdgeToEdgeReader from './03-reader/option-2';
import StageReader from './03-reader/option-3';
import ChipsTogglesCards from './04-search-subscriptions/option-1';
import PaletteTableBanners from './04-search-subscriptions/option-2';
import PublishersHub from './04-search-subscriptions/option-3';
import ChosenStates from './05-inbox-states/chosen';
import OneLineOneAction from './05-inbox-states/option-1';
import SuggestNextStep from './05-inbox-states/option-2';
import StayInPlace from './05-inbox-states/option-3';
import ChosenStudioLists from './06-studio-lists/chosen';
import StatCardsAndTables from './06-studio-lists/option-1';
import PipelineBoard from './06-studio-lists/option-2';
import WhatNeedsYou from './06-studio-lists/option-3';
import BottomPanelEditor from './07-studio-editor/option-1';
import InspectorEditor from './07-studio-editor/option-2';
import OneThingAtATime from './07-studio-editor/option-3';
import CleanCanvas from './07-studio-editor/option-4';
import OneDialog from './08-studio-publish/option-1';
import OneShortPage from './08-studio-publish/option-2';
import StayInTheEditor from './08-studio-publish/option-3';
import ThreePlainTables from './09-admin/option-1';
import OnePublisherAtATime from './09-admin/option-2';
import TheLogIsThePage from './09-admin/option-3';
import CentredAndBare from './10-auth-onboarding/option-1';
import SplitWithPromotion from './10-auth-onboarding/option-2';
import OneCardOnQuietCanvas from './10-auth-onboarding/option-3';
import ChosenAssets from './11-studio-assets/chosen';
import AssetGallery from './11-studio-assets/option-1';
import AssetTableOption from './11-studio-assets/option-2';
import ImagesInTheEditor from './11-studio-assets/option-3';
import OneAccountPage from './13-account-data/option-1';
import DialogOverTheInbox from './13-account-data/option-2';
import DeletingHasItsOwnPage from './13-account-data/option-3';
import OnePlainDocument from './14-privacy-policy/option-1';
import ContentsBesideTheText from './14-privacy-policy/option-2';
import TheShortVersionFirst from './14-privacy-policy/option-3';
import ChosenPublicBrands from './12-public-brands/chosen';
import TabsOverOneTable from './15-moderation/option-1';
import FeedOfCards from './15-moderation/option-2';
import OneAtATime from './15-moderation/option-3';
import OneSettingsPage from './16-publisher-verification/option-1';
import ThreeSteps from './16-publisher-verification/option-2';
import AskedWhereYouWork from './16-publisher-verification/option-3';
import TwoTables from './17-admin-users/option-1';
import BesideEachOther from './17-admin-users/option-2';
import SearchFirst from './17-admin-users/option-3';
import OnTheThing from './18-appeals/option-1';
import YourStanding from './18-appeals/option-2';
import Notices from './18-appeals/option-3';
import NumbersInTheList from './19-analytics/option-1';
import ReportPerPromotion from './19-analytics/option-2';
import AudienceOverTime from './19-analytics/option-3';
import ShareDialog from './20-follow-links/option-1';
import AFollowPage from './20-follow-links/option-2';
import ButtonBuilder from './20-follow-links/option-3';
import ListThenInbox from './12-public-brands/option-1';
import StorefrontOfEmails from './12-public-brands/option-2';
import LatestEmailsFirst from './12-public-brands/option-3';
import OneTeamPage from './21-publisher-teams/option-1';
import InviteInASidePanel from './21-publisher-teams/option-2';
import YourPublishers from './21-publisher-teams/option-3';
import TeamPageWithTabs from './21-publisher-teams/chosen';
import OnePlaceToStart from './22-template-gallery/option-1';
import TemplatesPageWithSections from './22-template-gallery/option-2';
import LibraryWithPreview from './22-template-gallery/option-3';
import PickerWithSnippetsSheet from './22-template-gallery/chosen';
import OneNotificationsPage from './23-notifications/option-1';
import BellOnEachSubscription from './23-notifications/option-2';
import AskedWhenYouFollow from './23-notifications/option-3';
import LabelsDownTheLeft from './24-inbox-organization/option-1';
import EverythingFromCommandK from './24-inbox-organization/option-2';
import ViewsBesideTheFolders from './24-inbox-organization/option-3';
import KeptAsYouRead from './25-installable-app/option-1';
import OnThisDeviceFolder from './25-installable-app/option-2';
import SyncStatusInTheHeader from './25-installable-app/option-3';
import TilesForEachUnit from './26-countdown/option-1';
import BandAcrossTheTop from './26-countdown/option-2';
import DeadlineWithABar from './26-countdown/option-3';
import OneSlideAtATime from './27-carousel/option-1';
import ARowOfCards from './27-carousel/option-2';
import BigImageWithThumbnails from './27-carousel/option-3';
import DividedRows from './28-accordion/option-1';
import SeparateCards from './28-accordion/option-2';
import ProductDetails from './28-accordion/option-3';
import AComponentsPanel from './29-studio-interactive/option-1';
import TabsBesideTheCode from './29-studio-interactive/option-2';
import EditItInThePreview from './29-studio-interactive/option-3';
import PanelWithEditingInThePreview from './29-studio-interactive/chosen';
import UnderlinedRow from './30-tabs/option-1';
import SegmentedControl from './30-tabs/option-2';
import ListBesideThePanel from './30-tabs/option-3';
import OneQuestionAtATime from './31-quiz/option-1';
import PictureCards from './31-quiz/option-2';
import AllOnOnePage from './31-quiz/option-3';
import DragTheDivider from './32-before-and-after/option-1';
import SliderUnderThePicture from './32-before-and-after/option-2';
import TwoButtons from './32-before-and-after/option-3';
import TopicsFromEachBrand from './33-segments/option-1';
import InterestsOnce from './33-segments/option-2';
import AskThenSaveGroups from './33-segments/option-3';
import WinnerToTheRest from './34-ab-subjects/option-1';
import HalfAndHalf from './34-ab-subjects/option-2';
import TestThenChoose from './34-ab-subjects/option-3';
import OnePromotionOnRepeat from './35-recurring-campaigns/option-1';
import SeriesYouApprove from './35-recurring-campaigns/option-2';
import RegularTimes from './35-recurring-campaigns/option-3';
import type { builtDesigns } from './built';
import ThreePlans from './36-plans/option-1';
import FollowsYourFollowers from './36-plans/option-2';
import AddWhatYouNeed from './36-plans/option-3';
import ChooseInThePanel from './37-update-published/option-1';
import OneUpdateButton from './37-update-published/option-2';
import CompareThenUpdate from './37-update-published/option-3';
import LikeYourInbox from './38-moderators/option-1';
import OneAtATimeModerators from './38-moderators/option-2';
import TableByDeadline from './38-moderators/option-3';
import InboxWithTabs from './38-moderators/chosen';

export const designs: Record<(typeof builtDesigns)[number], ComponentType> = {
	'01-overall-direction/option-1': WorkhorseInbox,
	'01-overall-direction/option-2': EditorialFeed,
	'01-overall-direction/option-3': ShowcaseInbox,
	'01-overall-direction/chosen': ChosenDirection,
	'02-inbox/option-1': CompactRows,
	'02-inbox/option-2': TwoLineCards,
	'02-inbox/option-3': TableWithSheet,
	'03-reader/option-1': TopBarReader,
	'03-reader/option-2': EdgeToEdgeReader,
	'03-reader/option-3': StageReader,
	'04-search-subscriptions/option-1': ChipsTogglesCards,
	'04-search-subscriptions/option-2': PaletteTableBanners,
	'04-search-subscriptions/option-3': PublishersHub,
	'05-inbox-states/option-1': OneLineOneAction,
	'05-inbox-states/option-2': SuggestNextStep,
	'05-inbox-states/option-3': StayInPlace,
	'05-inbox-states/chosen': ChosenStates,
	'06-studio-lists/option-1': StatCardsAndTables,
	'06-studio-lists/option-2': PipelineBoard,
	'06-studio-lists/option-3': WhatNeedsYou,
	'06-studio-lists/chosen': ChosenStudioLists,
	'07-studio-editor/option-1': BottomPanelEditor,
	'07-studio-editor/option-2': InspectorEditor,
	'07-studio-editor/option-3': OneThingAtATime,
	'07-studio-editor/option-4': CleanCanvas,
	'08-studio-publish/option-1': OneDialog,
	'08-studio-publish/option-2': OneShortPage,
	'08-studio-publish/option-3': StayInTheEditor,
	'09-admin/option-1': ThreePlainTables,
	'09-admin/option-2': OnePublisherAtATime,
	'09-admin/option-3': TheLogIsThePage,
	'10-auth-onboarding/option-1': CentredAndBare,
	'10-auth-onboarding/option-2': SplitWithPromotion,
	'10-auth-onboarding/option-3': OneCardOnQuietCanvas,
	'11-studio-assets/option-1': AssetGallery,
	'11-studio-assets/option-2': AssetTableOption,
	'11-studio-assets/option-3': ImagesInTheEditor,
	'11-studio-assets/chosen': ChosenAssets,
	'13-account-data/option-1': OneAccountPage,
	'13-account-data/option-2': DialogOverTheInbox,
	'13-account-data/option-3': DeletingHasItsOwnPage,
	'14-privacy-policy/option-1': OnePlainDocument,
	'14-privacy-policy/option-2': ContentsBesideTheText,
	'14-privacy-policy/option-3': TheShortVersionFirst,
	'12-public-brands/option-1': ListThenInbox,
	'12-public-brands/option-2': StorefrontOfEmails,
	'12-public-brands/option-3': LatestEmailsFirst,
	'12-public-brands/chosen': ChosenPublicBrands,
	'15-moderation/option-1': TabsOverOneTable,
	'15-moderation/option-2': FeedOfCards,
	'15-moderation/option-3': OneAtATime,
	'16-publisher-verification/option-1': OneSettingsPage,
	'16-publisher-verification/option-2': ThreeSteps,
	'16-publisher-verification/option-3': AskedWhereYouWork,
	'17-admin-users/option-1': TwoTables,
	'17-admin-users/option-2': BesideEachOther,
	'17-admin-users/option-3': SearchFirst,
	'18-appeals/option-1': OnTheThing,
	'18-appeals/option-2': YourStanding,
	'18-appeals/option-3': Notices,
	'19-analytics/option-1': NumbersInTheList,
	'19-analytics/option-2': ReportPerPromotion,
	'19-analytics/option-3': AudienceOverTime,
	'20-follow-links/option-1': ShareDialog,
	'20-follow-links/option-2': AFollowPage,
	'20-follow-links/option-3': ButtonBuilder,
	'21-publisher-teams/option-1': OneTeamPage,
	'21-publisher-teams/option-2': InviteInASidePanel,
	'21-publisher-teams/option-3': YourPublishers,
	'21-publisher-teams/chosen': TeamPageWithTabs,
	'22-template-gallery/option-1': OnePlaceToStart,
	'22-template-gallery/option-2': TemplatesPageWithSections,
	'22-template-gallery/option-3': LibraryWithPreview,
	'22-template-gallery/chosen': PickerWithSnippetsSheet,
	'23-notifications/option-1': OneNotificationsPage,
	'23-notifications/option-2': BellOnEachSubscription,
	'23-notifications/option-3': AskedWhenYouFollow,
	'24-inbox-organization/option-1': LabelsDownTheLeft,
	'24-inbox-organization/option-2': EverythingFromCommandK,
	'24-inbox-organization/option-3': ViewsBesideTheFolders,
	'25-installable-app/option-1': KeptAsYouRead,
	'25-installable-app/option-2': OnThisDeviceFolder,
	'25-installable-app/option-3': SyncStatusInTheHeader,
	'26-countdown/option-1': TilesForEachUnit,
	'26-countdown/option-2': BandAcrossTheTop,
	'26-countdown/option-3': DeadlineWithABar,
	'27-carousel/option-1': OneSlideAtATime,
	'27-carousel/option-2': ARowOfCards,
	'27-carousel/option-3': BigImageWithThumbnails,
	'28-accordion/option-1': DividedRows,
	'28-accordion/option-2': SeparateCards,
	'28-accordion/option-3': ProductDetails,
	'29-studio-interactive/option-1': AComponentsPanel,
	'29-studio-interactive/option-2': TabsBesideTheCode,
	'29-studio-interactive/option-3': EditItInThePreview,
	'29-studio-interactive/chosen': PanelWithEditingInThePreview,
	'30-tabs/option-1': UnderlinedRow,
	'30-tabs/option-2': SegmentedControl,
	'30-tabs/option-3': ListBesideThePanel,
	'31-quiz/option-1': OneQuestionAtATime,
	'31-quiz/option-2': PictureCards,
	'31-quiz/option-3': AllOnOnePage,
	'32-before-and-after/option-1': DragTheDivider,
	'32-before-and-after/option-2': SliderUnderThePicture,
	'32-before-and-after/option-3': TwoButtons,
	'33-segments/option-1': TopicsFromEachBrand,
	'33-segments/option-2': InterestsOnce,
	'33-segments/option-3': AskThenSaveGroups,
	'34-ab-subjects/option-1': WinnerToTheRest,
	'34-ab-subjects/option-2': HalfAndHalf,
	'34-ab-subjects/option-3': TestThenChoose,
	'35-recurring-campaigns/option-1': OnePromotionOnRepeat,
	'35-recurring-campaigns/option-2': SeriesYouApprove,
	'35-recurring-campaigns/option-3': RegularTimes,
	'36-plans/option-1': ThreePlans,
	'36-plans/option-2': FollowsYourFollowers,
	'36-plans/option-3': AddWhatYouNeed,
	'37-update-published/option-1': ChooseInThePanel,
	'37-update-published/option-2': OneUpdateButton,
	'37-update-published/option-3': CompareThenUpdate,
	'38-moderators/option-1': LikeYourInbox,
	'38-moderators/option-2': OneAtATimeModerators,
	'38-moderators/option-3': TableByDeadline,
	'38-moderators/chosen': InboxWithTabs
};
