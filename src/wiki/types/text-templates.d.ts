// Static template assets, inlined as strings by esbuild's text loader at build time
declare module "*.html" {
	const content: string;
	export default content;
}

declare module "*.css" {
	const content: string;
	export default content;
}
