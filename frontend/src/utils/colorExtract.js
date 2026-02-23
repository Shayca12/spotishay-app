export function extractColor(imageUrl) {
  return new Promise((resolve) => {
    if (!imageUrl) {
      resolve('#535353')
      return
    }
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas')
        canvas.width = 50
        canvas.height = 50
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, 50, 50)
        const data = ctx.getImageData(0, 0, 50, 50).data
        let r = 0, g = 0, b = 0, count = 0
        for (let i = 0; i < data.length; i += 16) {
          const cr = data[i], cg = data[i + 1], cb = data[i + 2]
          const brightness = (cr + cg + cb) / 3
          if (brightness > 30 && brightness < 220) {
            const saturation = Math.max(cr, cg, cb) - Math.min(cr, cg, cb)
            const weight = saturation > 30 ? 3 : 1
            r += cr * weight
            g += cg * weight
            b += cb * weight
            count += weight
          }
        }
        if (count > 0) {
          r = Math.round(r / count)
          g = Math.round(g / count)
          b = Math.round(b / count)
          resolve(`rgb(${r}, ${g}, ${b})`)
        } else {
          resolve('#535353')
        }
      } catch {
        resolve('#535353')
      }
    }
    img.onerror = () => resolve('#535353')
    img.src = imageUrl
  })
}
