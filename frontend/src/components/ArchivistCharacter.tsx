interface ArchivistCharacterProps {
  mouthOpen: boolean
}

function ArchivistCharacter({ mouthOpen }: ArchivistCharacterProps) {
  return (
    <div className="archivist-character" role="img" aria-label="The Archivist">
      <img src="/images/archivist-avatar.png" alt="" />
      <span className={`photo-mouth${mouthOpen ? ' is-open' : ''}`} aria-hidden="true"><i /></span>
    </div>
  )
}

export default ArchivistCharacter
