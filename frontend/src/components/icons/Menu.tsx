import Svg, { Path } from "react-native-svg";
import { IconProps } from "./icons.type";

const SvgMenu = ({ size = 24, color = "currentColor" }: IconProps) => (
	<Svg width={size} height={size} viewBox="0 -960 960 960">
		<Path fill={color} d="M160-720h640v80H160zm0 280h640v80H160zm0 280h640v80H160z" />
	</Svg>
);
export default SvgMenu;
