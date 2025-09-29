import { NextRequest, NextResponse } from 'next/server'
import { promises as fs } from 'fs'
import path from 'path'

export async function POST(request: NextRequest) {
  try {
    const { imageData } = await request.json()

    if (!imageData || typeof imageData !== 'string') {
      return NextResponse.json({ error: 'Image data is required and must be a string' }, { status: 400 })
    }

    // Create captures directory if it doesn't exist
    const capturesDir = path.join(process.cwd(), 'public', 'captures')
    try {
      await fs.access(capturesDir)
    } catch {
      await fs.mkdir(capturesDir, { recursive: true })
    }

    // Convert base64 to buffer
    const base64Data = imageData.replace(/^data:image\/\w+;base64,/, '')
    const buffer = Buffer.from(base64Data, 'base64')

    // Create unique filename
    const timestamp = Date.now()
    const filename = `capture-${timestamp}.jpg`
    const filepath = path.join(capturesDir, filename)

    // Write file
    await fs.writeFile(filepath, buffer)

    return NextResponse.json({
      success: true,
      filename,
      path: `/captures/${filename}`
    })
  } catch (error) {
    console.error('Error saving capture:', error)
    return NextResponse.json({ error: 'Failed to save capture' }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  try {
    const capturesDir = path.join(process.cwd(), 'public', 'captures')

    try {
      await fs.access(capturesDir)
    } catch {
      return NextResponse.json([])
    }

    const files = await fs.readdir(capturesDir)
    const imageFiles = files.filter(file =>
      file.endsWith('.jpg') || file.endsWith('.jpeg') || file.endsWith('.png')
    ).map(file => ({
      filename: file,
      path: `/captures/${file}`
    }))

    return NextResponse.json(imageFiles)
  } catch (error) {
    console.error('Error listing captures:', error)
    return NextResponse.json({ error: 'Failed to list captures' }, { status: 500 })
  }
}
