import React, { useState } from 'react';
import { Box, Text, useInput } from 'ink';
import TextInput from 'ink-text-input';
import { useServices } from '../context.js';
import { Header, KeyHints, Panel } from '../components.js';
import { colors } from '../theme.js';

interface PluginsScreenProps {
  onBack: () => void;
}

export function PluginsScreen({ onBack }: PluginsScreenProps) {
  const { pluginManager } = useServices();
  const plugins = pluginManager.getPlugins();
  const logs = pluginManager.getLogs();
  const menuItems = pluginManager.getMenuItems();
  const commands = pluginManager.getCommands();

  const [commandMode, setCommandMode] = useState(false);
  const [commandInput, setCommandInput] = useState('');
  const [commandOutput, setCommandOutput] = useState<string[]>([]);
  const [menuOutput, setMenuOutput] = useState('');

  const runCommand = async (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;

    const [name, ...args] = trimmed.split(/\s+/);
    const output: string[] = [];

    const ran = await pluginManager.executeCommand(name, args, (msg) => {
      output.push(msg);
    });

    if (!ran) {
      output.push(`Unknown command: ${name}`);
      output.push(`Available: ${commands.map((c) => c.name).join(', ') || 'none'}`);
    }

    setCommandOutput(output);
    setCommandInput('');
    setCommandMode(false);
  };

  useInput((input, key) => {
    if (commandMode) {
      if (key.escape) {
        setCommandMode(false);
        setCommandInput('');
        return;
      }
      if (key.return) {
        void runCommand(commandInput);
      }
      return;
    }

    if (key.escape || input === 'q') {
      onBack();
      return;
    }

    if (input === ':') {
      setCommandMode(true);
      return;
    }

    const menuIndex = parseInt(input, 10) - 1;
    if (!Number.isNaN(menuIndex) && menuItems[menuIndex]) {
      void (async () => {
        const result = await menuItems[menuIndex].action();
        setMenuOutput(result);
      })();
    }
  });

  return (
    <Box flexDirection="column">
      <Header
        title="Plugins"
        subtitle={`${plugins.length} loaded · extend ticketui with custom hooks and commands`}
      />

      <Box gap={2}>
        <Panel title="Loaded Plugins" width="50%">
          {plugins.length === 0 ? (
            <Text color={colors.muted}>No plugins loaded.</Text>
          ) : (
            plugins.map((loaded) => (
              <Box key={loaded.sourcePath} flexDirection="column" marginBottom={1}>
                <Text bold color={colors.brand}>
                  {loaded.plugin.manifest.name} v{loaded.plugin.manifest.version}
                </Text>
                {loaded.plugin.manifest.description ? (
                  <Text color={colors.muted}>{loaded.plugin.manifest.description}</Text>
                ) : null}
                <Text color={colors.muted}>
                  {loaded.plugin.manifest.author ?? 'Unknown author'}
                </Text>
                <Text color={colors.muted} dimColor>
                  {loaded.sourcePath}
                </Text>
              </Box>
            ))
          )}
        </Panel>

        <Panel title="Plugin Actions" flexGrow={1}>
          {menuItems.length === 0 ? (
            <Text color={colors.muted}>No menu items registered.</Text>
          ) : (
            menuItems.map((item, i) => (
              <Text key={`${item.pluginName}-${item.label}`}>
                <Text bold color={colors.highlight}>
                  {i + 1}
                </Text>{' '}
                {item.label}
                {item.description ? (
                  <Text color={colors.muted}> — {item.description}</Text>
                ) : null}
              </Text>
            ))
          )}

          {menuOutput ? (
            <Box marginTop={1}>
              <Text color={colors.success}>{menuOutput}</Text>
            </Box>
          ) : null}
        </Panel>
      </Box>

      <Box marginTop={1}>
        <Panel title="Commands">
          {commands.length === 0 ? (
            <Text color={colors.muted}>No commands registered. Press : to try anyway.</Text>
          ) : (
            commands.map((cmd) => (
              <Text key={`${cmd.pluginName}-${cmd.name}`}>
                <Text bold color={colors.accent}>
                  :{cmd.name}
                </Text>{' '}
                {cmd.description}
                {cmd.usage ? <Text color={colors.muted}> ({cmd.usage})</Text> : null}
              </Text>
            ))
          )}
        </Panel>
      </Box>

      {logs.length > 0 ? (
        <Box marginTop={1}>
          <Panel title="Plugin Logs">
            {logs.slice(-5).map((log, i) => (
              <Text key={i} color={colors.muted}>
                [{log.plugin}] {log.message}
              </Text>
            ))}
          </Panel>
        </Box>
      ) : null}

      {commandMode ? (
        <Box marginTop={1}>
          <Text color={colors.brand}>Command: </Text>
          <TextInput
            value={commandInput}
            onChange={setCommandInput}
            placeholder="command arg1 arg2"
          />
        </Box>
      ) : null}

      {commandOutput.length > 0 ? (
        <Box marginTop={1} flexDirection="column">
          {commandOutput.map((line, i) => (
            <Text key={i} color={colors.success}>
              {line}
            </Text>
          ))}
        </Box>
      ) : null}

      <KeyHints
        keys={[
          { key: '1-9', label: 'Run menu action' },
          { key: ':', label: 'Run command' },
          { key: 'Esc', label: 'Back' },
        ]}
      />
    </Box>
  );
}
