import { invoke } from '@tauri-apps/api/core'
import { listen } from '@tauri-apps/api/event'

function hasTauri() {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window
}

/**
 * @returns {Promise<string | null>} Selected path or null
 */
export async function pickWorkspaceDirectory() {
  if (!hasTauri()) {
    return window.prompt('Workspace path') || null
  }
  const { open } = await import('@tauri-apps/plugin-dialog')
  const selected = await open({
    title: 'Open workspace folder',
    directory: true,
    multiple: false,
  })
  if (selected == null) return null
  if (Array.isArray(selected)) return selected[0] ?? null
  return selected
}

export async function tauriInvoke(command, payload = {}) {
  if (!hasTauri()) {
    throw new Error('Tauri runtime is unavailable')
  }
  return invoke(command, payload)
}

export async function openWorkspace(path) {
  return tauriInvoke('set_workspace_root', { path })
}

export async function getWorkspaceRoot() {
  return tauriInvoke('get_workspace_root')
}

export async function listDir(path) {
  return tauriInvoke('list_dir', { path })
}

export async function listWorkspaceTree(path) {
  return tauriInvoke('list_workspace_tree', { path })
}

export async function readWorkspaceFile(path) {
  return tauriInvoke('read_file', { path })
}

export async function writeWorkspaceFile(path, contents) {
  return tauriInvoke('write_file', { path, contents })
}

export async function createWorkspaceEntry(path, entryType = 'file') {
  return tauriInvoke('create_entry', { path, entry_type: entryType })
}

export async function renameWorkspaceEntry(fromPath, toPath) {
  return tauriInvoke('rename_entry', { from_path: fromPath, to_path: toPath })
}

export async function deleteWorkspaceEntry(path) {
  return tauriInvoke('delete_entry', { path })
}

export async function searchWorkspace(query) {
  return tauriInvoke('search_workspace', { query })
}

export async function replaceInWorkspace(query, replacement, includeGlob = '') {
  return tauriInvoke('replace_in_workspace', { query, replacement, include_glob: includeGlob })
}

export async function detectRuntime(language) {
  return tauriInvoke('detect_runtime', { language })
}

export async function debugStart(language, filePath, entryLine = 1) {
  return tauriInvoke('debug_start', {
    req: { language, file_path: filePath, entry_line: entryLine },
  })
}

export async function debugSetBreakpoints(id, breakpoints) {
  return tauriInvoke('debug_set_breakpoints', {
    req: { id, breakpoints },
  })
}

export async function debugAddWatch(id, watch) {
  return tauriInvoke('debug_add_watch', {
    req: { id, watch },
  })
}

export async function debugStepOver(id) {
  return tauriInvoke('debug_step_over', { req: { id } })
}

export async function debugContinue(id) {
  return tauriInvoke('debug_continue', { req: { id } })
}

export async function debugGet(id) {
  return tauriInvoke('debug_get', { req: { id } })
}

export async function debugStop(id) {
  return tauriInvoke('debug_stop', { req: { id } })
}

export async function dapStartAdapter(command, args = [], cwd) {
  return tauriInvoke('dap_start_adapter', { req: { command, args, cwd } })
}

export async function dapSend(id, message) {
  return tauriInvoke('dap_send', { req: { id, message } })
}

export async function dapStopAdapter(id) {
  return tauriInvoke('dap_stop_adapter', { req: { id } })
}

export async function dapListAdapters() {
  return tauriInvoke('dap_list_adapters')
}

export async function startProcess(command, args, cwd) {
  return tauriInvoke('start_process', {
    req: { command, args, cwd },
  })
}

export async function startProcessProfile(profile) {
  return tauriInvoke('start_process_profile', { req: profile })
}

export async function sendProcessInput(id, input) {
  return tauriInvoke('write_process_input', { req: { id, input } })
}

export async function killProcess(id) {
  return tauriInvoke('kill_process', { req: { id } })
}

export async function gitStatus(repoPath) {
  return tauriInvoke('git_status', { req: { repo_path: repoPath } })
}

export async function gitStage(repoPath, pathspec) {
  return tauriInvoke('git_stage', { req: { repo_path: repoPath, pathspec } })
}

export async function gitUnstage(repoPath, pathspec) {
  return tauriInvoke('git_unstage', { req: { repo_path: repoPath, pathspec } })
}

export async function gitCommit(repoPath, message) {
  return tauriInvoke('git_commit', { req: { repo_path: repoPath, message } })
}

export async function gitDiff(repoPath, pathspec = '') {
  return tauriInvoke('git_diff', { req: { repo_path: repoPath, pathspec } })
}

export async function gitCurrentBranch(repoPath) {
  return tauriInvoke('git_current_branch', { req: { repo_path: repoPath } })
}

export async function gitListBranches(repoPath) {
  return tauriInvoke('git_list_branches', { req: { repo_path: repoPath } })
}

export async function gitCheckout(repoPath, branch) {
  return tauriInvoke('git_checkout', { req: { repo_path: repoPath, branch } })
}

export async function gitCheckoutNew(repoPath, branch) {
  return tauriInvoke('git_checkout_new', { req: { repo_path: repoPath, branch } })
}

export async function gitPull(repoPath, remote = null, branch = null) {
  return tauriInvoke('git_pull', { req: { repo_path: repoPath, remote, branch } })
}

export async function gitPush(repoPath, options = {}) {
  const { remote = null, branch = null, setUpstream = false } = options
  return tauriInvoke('git_push', {
    req: { repo_path: repoPath, remote, branch, set_upstream: setUpstream },
  })
}

export async function lspStart(command, args, workspaceRoot) {
  return tauriInvoke('lsp_start', {
    req: { command, args, workspace_root: workspaceRoot },
  })
}

export async function lspStop(id) {
  return tauriInvoke('lsp_stop', { req: { id } })
}

export async function lspSend(id, message) {
  return tauriInvoke('lsp_send', { req: { id, message } })
}

export async function lspAnalyzeDocument(language, path, content) {
  return tauriInvoke('lsp_analyze_document', {
    req: { language, path, content },
  })
}

export async function setExecutionMode(mode) {
  return tauriInvoke('set_execution_mode', { req: { mode } })
}

export async function getExecutionMode() {
  return tauriInvoke('get_execution_mode')
}

export async function setWorkspaceTrust(trusted) {
  return tauriInvoke('set_workspace_trust', { req: { trusted } })
}

export async function getWorkspaceTrust() {
  return tauriInvoke('get_workspace_trust')
}

export async function extensionHostStart(command, args = []) {
  return tauriInvoke('extension_host_start', { req: { command, args } })
}

export async function extensionHostStop(id) {
  return tauriInvoke('extension_host_stop', { req: { id } })
}

export async function extensionHostList() {
  return tauriInvoke('extension_host_list')
}

export async function systemHealth() {
  return tauriInvoke('system_health')
}

export async function listenProcessOutput(handler) {
  if (!hasTauri()) return () => {}
  const unlisten = await listen('process-output', (event) => handler(event.payload))
  return unlisten
}

export async function listenProcessExit(handler) {
  if (!hasTauri()) return () => {}
  const unlisten = await listen('process-exit', (event) => handler(event.payload))
  return unlisten
}

export async function listenLspOutput(handler) {
  if (!hasTauri()) return () => {}
  const unlisten = await listen('lsp-output', (event) => handler(event.payload))
  return unlisten
}

export async function listenDapOutput(handler) {
  if (!hasTauri()) return () => {}
  const unlisten = await listen('dap-output', (event) => handler(event.payload))
  return unlisten
}
