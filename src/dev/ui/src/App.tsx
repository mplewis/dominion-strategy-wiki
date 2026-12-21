import styled from "@emotion/styled";
import { ContentFrame, ErrorAlert, LoadingSpinner, Navigation } from "./components";
import { useCardSets } from "./hooks/useCardSets";
import { usePageData } from "./hooks/usePageData";
import { useServerConnection } from "./hooks/useServerConnection";
import { useWikiClientHeader } from "./hooks/useWikiClientHeader";
import type { WikiPageData } from "./types";

/** Main application container with column layout and fixed app-shell height */
const AppContainer = styled.div`
	display: flex;
	flex-direction: column;
	height: 100vh;
	overflow: hidden;
	background-color: #ccc;
`;

/** Content wrapper with centered max-width layout, scrollable when content overflows */
const ContentWrapper = styled.div`
	display: flex;
	flex-direction: column;
	flex: 1;
	min-height: 0;
	overflow: auto;
	padding: 20px;
	max-width: 80rem;
	margin: 0 auto;
	width: 100%;
`;

/** Renders the main content area based on loading and page data state */
const renderContent = (loading: boolean, pageData: WikiPageData | null) => {
	if (loading) return <LoadingSpinner />;
	if (pageData) return <ContentFrame pageData={pageData} />;
	return null;
};

/** Main application component */
const App = () => {
	const { cardSets, selectedSet, setSelectedSet, error: setsError } = useCardSets();
	const { clientHeader, setClientHeader } = useWikiClientHeader();
	const { pageData, loading, error: pageError, refresh } = usePageData(selectedSet, clientHeader);
	const { isConnected, connectionError, wsMessage } = useServerConnection(refresh);

	return (
		<AppContainer>
			<Navigation
				selectedSet={selectedSet}
				cardSets={cardSets}
				loading={loading}
				wsConnected={isConnected}
				connectionError={connectionError}
				wsMessage={wsMessage}
				clientHeader={clientHeader}
				onClientHeaderChange={setClientHeader}
				onSetChange={setSelectedSet}
				onRefresh={refresh}
			/>

			<ContentWrapper>
				{setsError && <ErrorAlert message={setsError} />}
				{pageError && <ErrorAlert message={pageError} />}
				{selectedSet && renderContent(loading, pageData)}
			</ContentWrapper>
		</AppContainer>
	);
};

export default App;
