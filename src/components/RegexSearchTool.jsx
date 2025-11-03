import React, { useState, useEffect, useRef } from 'react';

const RegexSearchTool = () => {
  const [inputText, setInputText] = useState('');
  const [outputText, setOutputText] = useState('');
  const [regexPattern, setRegexPattern] = useState('');
  const [outputFormat, setOutputFormat] = useState('$&');
  const [fileName, setFileName] = useState('');
  const [regexFlags, setRegexFlags] = useState('g');
  const [errorMessage, setErrorMessage] = useState('');
  const regexPatternRef = useRef(null);

  // Process regex matches and format output
  const processRegex = () => {
    setErrorMessage('');
    
    if (!regexPattern) {
      setErrorMessage('Please enter a regex pattern');
      return;
    }

    if (!inputText) {
      setErrorMessage('Please load an input file or enter text');
      return;
    }

    try {
      // Create regex with user-defined flags
      const regex = new RegExp(regexPattern, regexFlags);
      const matches = [];
      
      if (regexFlags.includes('g')) {
        // Global flag: find all matches
        let match;
        const globalRegex = new RegExp(regexPattern, regexFlags);
        
        while ((match = globalRegex.exec(inputText)) !== null) {
          matches.push(match);
          
          // Prevent infinite loop for zero-width matches
          if (match.index === globalRegex.lastIndex) {
            globalRegex.lastIndex++;
          }
        }
      } else {
        // Single match
        const match = regex.exec(inputText);
        if (match) {
          matches.push(match);
        }
      }

      if (matches.length === 0) {
        setOutputText('No matches found');
        return;
      }

      // Format each match according to the output format
      const formattedMatches = matches.map(match => {
        let formatted = outputFormat;
        
        // Replace $& with full match
        formatted = formatted.replace(/\$&/g, match[0]);
        
        // Replace $1, $2, etc. with capture groups
        for (let i = 1; i < match.length; i++) {
          const groupValue = match[i] !== undefined ? match[i] : '';
          formatted = formatted.replace(new RegExp(`\\$${i}`, 'g'), groupValue);
        }
        
        // Replace $` with text before match
        formatted = formatted.replace(/\$`/g, inputText.substring(0, match.index));
        
        // Replace $' with text after match
        formatted = formatted.replace(/\$'/g, inputText.substring(match.index + match[0].length));
        
        // Replace \n with newline
        formatted = formatted.replace(/\\n/g, '\n');
        
        // Replace \t with tab
        formatted = formatted.replace(/\\t/g, '\t');
        
        return formatted;
      });

      setOutputText(formattedMatches.join('\n'));
      
    } catch (error) {
      setErrorMessage(`Regex error: ${error.message}`);
    }
  };

  // Open file handler
  const handleOpenFile = async () => {
    try {
      const result = await window.electronAPI.openFile();
      
      if (result.canceled) {
        return;
      }
      
      if (result.error) {
        setErrorMessage(`Error opening file: ${result.error}`);
        return;
      }
      
      setInputText(result.content);
      setFileName(result.fileName);
      setOutputText('');
      setErrorMessage('');
    } catch (error) {
      setErrorMessage(`Error: ${error.message}`);
    }
  };

  // Save file handler
  const handleSaveFile = async () => {
    if (!outputText) {
      setErrorMessage('No output to save');
      return;
    }
    
    try {
      const result = await window.electronAPI.saveFile(outputText);
      
      if (result.canceled) {
        return;
      }
      
      if (result.error) {
        setErrorMessage(`Error saving file: ${result.error}`);
        return;
      }
      
      setErrorMessage('');
      alert('File saved successfully!');
    } catch (error) {
      setErrorMessage(`Error: ${error.message}`);
    }
  };

  // Copy to clipboard handler
  const handleCopyToClipboard = async () => {
    if (!outputText) {
      setErrorMessage('No output to copy');
      return;
    }
    
    try {
      await navigator.clipboard.writeText(outputText);
      alert('Copied to clipboard!');
      setErrorMessage('');
    } catch (error) {
      setErrorMessage(`Error copying to clipboard: ${error.message}`);
    }
  };

  // Listen to application menu actions
  useEffect(() => {
    if (!window.electronAPI || !window.electronAPI.onMenuAction) return;

    const unsubscribe = window.electronAPI.onMenuAction((action) => {
      switch (action) {
        case 'open-file':
          handleOpenFile();
          break;
        case 'save-file':
          handleSaveFile();
          break;
        case 'copy-output':
          handleCopyToClipboard();
          break;
        case 'focus-regex':
          if (regexPatternRef.current) {
            regexPatternRef.current.focus();
          }
          break;
        default:
          break;
      }
    });

    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, [outputText]);

  return (
    <div className="app-container">
      <div className="main-content">
        {/* Input Section */}
        <div className="section input-section">
          <div className="section-header">
            <h2>Input</h2>
            {fileName && <span className="file-name">File: {fileName}</span>}
            <button onClick={handleOpenFile} className="btn btn-primary">
              📂 Open File
            </button>
          </div>
          <textarea
            className="text-area"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Open a file or paste your text here..."
          />
        </div>

        {/* Controls Section */}
        <div className="controls-section">
          <div className="control-group">
            <div className="control-label">
              <label htmlFor="regex-pattern">Regex Pattern:</label>
              <small className="help-text">
                Common flags: g (global), i (case-insensitive), m (multiline), s (dotAll)
              </small>
            </div>
            <div className="regex-input-group">
              <input
                id="regex-pattern"
                type="text"
                value={regexPattern}
                onChange={(e) => setRegexPattern(e.target.value)}
                placeholder="e.g., (\w+)@(\w+\.\w+)"
                className="input-field"
                ref={regexPatternRef}
              />
              <input
                type="text"
                value={regexFlags}
                onChange={(e) => setRegexFlags(e.target.value)}
                placeholder="Flags"
                className="flags-input"
                title="Regex flags (e.g., g, i, m)"
              />
            </div>
          </div>

          <div className="control-group">
            <div className="control-label">
              <label htmlFor="output-format">Output Format:</label>
              <small className="help-text">
                Use: $& (full match), $1, $2... (groups), $` (before), $' (after), \n (newline), \t (tab)
              </small>
            </div>
            <input
              id="output-format"
              type="text"
              value={outputFormat}
              onChange={(e) => setOutputFormat(e.target.value)}
              placeholder="e.g., $& or $1 - $2"
              className="input-field"
            />
          </div>

          <button onClick={processRegex} className="btn btn-success btn-large">
            🔍 Search & Format
          </button>

          {errorMessage && (
            <div className="error-message">
              ⚠️ {errorMessage}
            </div>
          )}
        </div>

        {/* Output Section */}
        <div className="section output-section">
          <div className="section-header">
            <h2>Output</h2>
            <div className="button-group">
              <button onClick={handleCopyToClipboard} className="btn btn-secondary">
                📋 Copy
              </button>
              <button onClick={handleSaveFile} className="btn btn-primary">
                💾 Save
              </button>
            </div>
          </div>
          <textarea
            className="text-area"
            value={outputText}
            readOnly
            placeholder="Output will appear here..."
          />
        </div>
      </div>
    </div>
  );
};

export default RegexSearchTool;
