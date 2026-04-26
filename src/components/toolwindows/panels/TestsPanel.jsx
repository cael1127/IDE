export default function TestsPanel({
  testProfiles = [],
  discoveredTests = [],
  onRunProfile,
  onOpenTestFile,
}) {
  return (
    <div className="dock-list">
      <strong>Test Profiles</strong>
      {testProfiles.length ? (
        testProfiles.map((profile) => (
          <div key={profile.id} className="git-item-row">
            <div>{profile.name}</div>
            <code>
              {profile.command} {(profile.args || []).join(' ')}
            </code>
            <button type="button" className="dock-link-btn" onClick={() => onRunProfile?.(profile)}>
              Run
            </button>
          </div>
        ))
      ) : (
        <div>No test profiles available</div>
      )}

      <div className="dock-section">
        <strong>Discovered Test Files</strong>
        {discoveredTests.length ? (
          discoveredTests.map((file) => (
            <button
              key={file.path}
              type="button"
              className="dock-link-btn"
              onClick={() => onOpenTestFile?.(file)}
            >
              {file.name}
            </button>
          ))
        ) : (
          <div>No test files discovered</div>
        )}
      </div>
    </div>
  )
}
