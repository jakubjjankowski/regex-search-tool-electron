import * as React from 'react';
import { createRoot } from 'react-dom/client';
import RegexSearchTool from './components/RegexSearchTool.jsx';

const root = createRoot(document.body);
root.render(
    <React.StrictMode>
        <RegexSearchTool />
    </React.StrictMode>
);
