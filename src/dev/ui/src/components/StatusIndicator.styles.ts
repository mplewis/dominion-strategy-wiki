import styled from "@emotion/styled";

/** Color palette for status indicator states */
const COLORS = {
	SUCCESS: {
		BACKGROUND: "#dcfce7",
		TEXT: "#166534",
		BORDER: "#bbf7d0",
		DOT: "#16a34a",
	},
	WARNING: {
		BACKGROUND: "#fef3c7",
		TEXT: "#92400e",
		BORDER: "#fde68a",
		DOT: "#d97706",
	},
	ERROR: {
		BACKGROUND: "#fee2e2",
		TEXT: "#b91c1c",
		BORDER: "#fca5a5",
		DOT: "#dc2626",
	},
} as const;

/** Props that drive the color state of the status indicator */
interface StatusColorsProps {
	/** Whether the connection is open */
	connected: boolean;
	/** Whether a build is in progress */
	isBuilding: boolean;
	/** Whether the status is an error */
	isError?: boolean;
}

/** Resolves the color palette for the current status state */
function getColors(props: StatusColorsProps) {
	if (props.isError) {
		return COLORS.ERROR;
	}
	if (props.isBuilding) {
		return COLORS.WARNING;
	}
	if (props.connected) {
		return COLORS.SUCCESS;
	}
	return COLORS.WARNING;
}

/** Status indicator container with color states and fade transition */
export const StatusContainer = styled.div<{
	connected: boolean;
	isVisible: boolean;
	isBuilding: boolean;
	isError: boolean;
}>`
	display: flex;
	align-items: center;
	gap: 0.5rem;
	padding: 0.5rem 0.75rem;
	font-size: 0.75rem;
	border-radius: 0.375rem;
	background-color: ${(props) => getColors(props).BACKGROUND};
	color: ${(props) => getColors(props).TEXT};
	border: 1px solid ${(props) => getColors(props).BORDER};
	opacity: ${(props) => (props.isVisible ? 1 : 0)};
	transition: opacity 800ms ease-out;
`;

/** Status dot indicator */
export const StatusDot = styled.div<{ connected: boolean; isBuilding: boolean; isError: boolean }>`
	width: 8px;
	height: 8px;
	border-radius: 50%;
	background-color: ${(props) => getColors(props).DOT};
`;
