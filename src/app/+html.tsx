import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

// This file is web-only and used to configure the root HTML for every
// web page during static rendering.
// The contents of this function only run in Node.js environments and
// do not have access to the DOM or browser APIs.
export default function Root({ children }: Readonly<PropsWithChildren>) {
	// Since SDK 58 the router hands the page's stylesheets, scripts and metadata to the root
	// HTML as nodes; a root that leaves them out serves a page with no CSS and no JavaScript.
	const { htmlAttributes, bodyAttributes, headNodes, bodyNodes } = useServerDocumentContext();

	return (
		<html lang="tr" {...htmlAttributes} className="bg-background">
			<head>
				<meta charSet="utf-8" />
				<meta httpEquiv="X-UA-Compatible" content="IE=edge" />
				<meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />

				{/*
          Disable body scrolling on web. This makes ScrollView components work closer to how they do on native.
          However, body scrolling is often nice to have for mobile web. If you want to enable it, remove this line.
        */}
				<ScrollViewStyleReset />

				{headNodes}
			</head>
			<body {...bodyAttributes} className="bg-background text-foreground">
				{children}
				{bodyNodes}
			</body>
		</html>
	);
}
