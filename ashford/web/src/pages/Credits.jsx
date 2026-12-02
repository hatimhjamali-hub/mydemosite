import credits from '../credits.json'

const LICENCES = {
  by: ['CC BY 2.0', 'https://creativecommons.org/licenses/by/2.0/'],
  'by-sa': ['CC BY-SA 2.0', 'https://creativecommons.org/licenses/by-sa/2.0/'],
  cc0: ['CC0', 'https://creativecommons.org/publicdomain/zero/1.0/'],
  unsplash: ['Unsplash Licence', 'https://unsplash.com/license'],
}

export default function Credits() {
  return (
    <div className="page">
      <h1>Picture credits</h1>
      <p className="prose">Photos from Unsplash. Each car was cut out of its photo so its name can sit behind it, and the number plates were painted out. The 3D model on the home page is “Concept Car” by Eric Chadwick, Darmstadt Graphics Group (from a public-domain model by Unity Fan), published in the Khronos glTF Sample Assets under CC BY 4.0. Ashford & Vale presents it as its own made-up car, “the Commission”.</p>
      <ul className="credits">
        {credits.map((item) => {
          const [name, link] = LICENCES[item.licence] ?? [item.licence, item.source]
          return (
            <li key={item.picture}>
              <img src={item.picture} alt="" loading="lazy" />
              <span>“{item.title}” by {item.by}, <a href={link} rel="noreferrer">{name}</a> · <a href={item.source} rel="noreferrer">source</a></span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
