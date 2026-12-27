interface TravelerCharacterProps {
  mouthOpen: boolean
}

function TravelerCharacter({ mouthOpen }: TravelerCharacterProps) {
  return (
    <div className="traveler-character" role="img" aria-label="The Traveler">
      <img src="/images/Traveler%20Avatar.png" alt="" />
      <span className={`traveler-mouth${mouthOpen ? ' is-open' : ''}`} aria-hidden="true"><i /></span>
    </div>
  )
}

export default TravelerCharacter
