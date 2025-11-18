'use client'

import { useState, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { AlertCircle, Copy, Download, Loader2, Sparkles, Twitter, Linkedin, Mail, MessageSquare, RefreshCw } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'

// Agent IDs from PRD
const MANAGER_AGENT_ID = '691c740c499310d238fb12f2'
const TWITTER_AGENT_ID = '691c73d18909926a9de5e458'
const LINKEDIN_AGENT_ID = '691c73d966a08f7a747562c9'
const NEWSLETTER_AGENT_ID = '691c73ed731731d9a93a8662'
const REDDIT_AGENT_ID = '691c73f666a08f7a747562d6'

interface ContentResult {
  twitter?: {
    tweets?: Array<{
      tweet_number: number
      content: string
      character_count: number
      angle: string
      hashtags: string[]
      engagement_potential: string
    }>
    summary: string
  }
  linkedin?: {
    post?: {
      hook: string
      body: string
      call_to_action: string
      hashtags: string[]
      word_count: number
      target_audience: string
      engagement_potential: string
    }
    summary: string
  }
  newsletter?: {
    subject_line: string
    introduction: string
    body_sections: Array<{
      section_number: number
      title: string
      content: string
    }>
    actionable_takeaways: string[]
    call_to_action: string
    word_count: number
    engagement_potential: string
  }
  reddit?: {
    reddit_post?: {
      title: string
      suggested_subreddit: string
      opening_hook: string
      body: string
      discussion_prompt: string
      word_count: number
      tone: string
      discussion_potential: string
      community_fit: string
    }
    summary: string
  }
  content_generation_summary?: {
    original_idea: string
    platforms_generated: number
    total_content_pieces: number
  }
  aggregated_content?: any
}

export default function HomePage() {
  const [contentIdea, setContentIdea] = useState('')
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState<ContentResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [editingContent, setEditingContent] = useState<Record<string, string>>({})

  const generateContent = useCallback(async () => {
    if (!contentIdea.trim() || contentIdea.length < 10) {
      setError('Please enter at least 10 characters for your content idea')
      return
    }

    setLoading(true)
    setError(null)
    setResults(null)

    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: contentIdea,
          agent_id: MANAGER_AGENT_ID,
        }),
      })

      const data = await response.json()

      if (!data.success) {
        throw new Error(data.error || 'Failed to generate content')
      }

      // Parse the response - handle both object and string formats
      let contentData = data.response
      if (typeof contentData === 'string') {
        try {
          contentData = JSON.parse(contentData)
        } catch (e) {
          contentData = data.response
        }
      }

      // Extract the result field if it exists
      const resultData = contentData?.result || contentData
      setResults(resultData)

      // Initialize editing content with existing content
      const initialEdits: Record<string, string> = {}
      if (resultData?.aggregated_content?.twitter?.tweets) {
        resultData.aggregated_content.twitter.tweets.forEach((tweet: any, idx: number) => {
          initialEdits[`tweet-${idx}`] = tweet.content || ''
        })
      }
      if (resultData?.aggregated_content?.linkedin?.post) {
        initialEdits['linkedin-hook'] = resultData.aggregated_content.linkedin.post.hook || ''
        initialEdits['linkedin-body'] = resultData.aggregated_content.linkedin.post.body || ''
        initialEdits['linkedin-cta'] = resultData.aggregated_content.linkedin.post.call_to_action || ''
      }
      if (resultData?.aggregated_content?.newsletter) {
        initialEdits['newsletter-subject'] = resultData.aggregated_content.newsletter.subject_line || ''
        initialEdits['newsletter-intro'] = resultData.aggregated_content.newsletter.introduction || ''
        resultData.aggregated_content.newsletter.body_sections?.forEach((section: any, idx: number) => {
          initialEdits[`newsletter-section-${idx}-title`] = section.title || ''
          initialEdits[`newsletter-section-${idx}-content`] = section.content || ''
        })
      }
      if (resultData?.aggregated_content?.reddit?.reddit_post) {
        initialEdits['reddit-title'] = resultData.aggregated_content.reddit.reddit_post.title || ''
        initialEdits['reddit-body'] = resultData.aggregated_content.reddit.reddit_post.body || ''
        initialEdits['reddit-prompt'] = resultData.aggregated_content.reddit.reddit_post.discussion_prompt || ''
      }
      setEditingContent(initialEdits)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate content. Please try again.')
      console.error('Generation error:', err)
    } finally {
      setLoading(false)
    }
  }, [contentIdea])

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
  }

  const downloadContent = () => {
    if (!results) return

    let content = `Content Repurposing Studio - Generated Content\n`
    content += `Original Idea: ${contentIdea}\n`
    content += `Generated: ${new Date().toLocaleString()}\n\n`

    // Twitter section
    if (results.aggregated_content?.twitter?.tweets) {
      content += `TWITTER (5 Tweets)\n${'='.repeat(50)}\n\n`
      results.aggregated_content.twitter.tweets.forEach((tweet: any, idx: number) => {
        const tweetContent = editingContent[`tweet-${idx}`] || tweet.content
        content += `Tweet ${idx + 1} (${tweet.angle})\n${tweetContent}\n\n`
      })
    }

    // LinkedIn section
    if (results.aggregated_content?.linkedin?.post) {
      content += `\nLINKEDIN\n${'='.repeat(50)}\n\n`
      const linkedinHook = editingContent['linkedin-hook'] || results.aggregated_content.linkedin.post.hook
      const linkedinBody = editingContent['linkedin-body'] || results.aggregated_content.linkedin.post.body
      const linkedinCta = editingContent['linkedin-cta'] || results.aggregated_content.linkedin.post.call_to_action
      content += `${linkedinHook}\n\n${linkedinBody}\n\n${linkedinCta}\n`
    }

    // Newsletter section
    if (results.aggregated_content?.newsletter) {
      content += `\nNEWSLETTER\n${'='.repeat(50)}\n\n`
      const subject = editingContent['newsletter-subject'] || results.aggregated_content.newsletter.subject_line
      const intro = editingContent['newsletter-intro'] || results.aggregated_content.newsletter.introduction
      content += `Subject: ${subject}\n\n${intro}\n\n`

      results.aggregated_content.newsletter.body_sections?.forEach((section: any, idx: number) => {
        const sectionTitle = editingContent[`newsletter-section-${idx}-title`] || section.title
        const sectionContent = editingContent[`newsletter-section-${idx}-content`] || section.content
        content += `${sectionTitle}\n${sectionContent}\n\n`
      })

      const cta = results.aggregated_content.newsletter.call_to_action
      content += `${cta}\n`
    }

    // Reddit section
    if (results.aggregated_content?.reddit?.reddit_post) {
      content += `\nREDDIT\n${'='.repeat(50)}\n\n`
      const redditTitle = editingContent['reddit-title'] || results.aggregated_content.reddit.reddit_post.title
      const redditBody = editingContent['reddit-body'] || results.aggregated_content.reddit.reddit_post.body
      const redditPrompt = editingContent['reddit-prompt'] || results.aggregated_content.reddit.reddit_post.discussion_prompt
      content += `Title: ${redditTitle}\n\n${redditBody}\n\nDiscussion Prompt: ${redditPrompt}\n`
    }

    const element = document.createElement('a')
    element.setAttribute('href', `data:text/plain;charset=utf-8,${encodeURIComponent(content)}`)
    element.setAttribute('download', `content-${Date.now()}.txt`)
    element.style.display = 'none'
    document.body.appendChild(element)
    element.click()
    document.body.removeChild(element)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50">
      {/* Header */}
      <header className="border-b border-purple-200 bg-white sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-purple-600 to-blue-600 rounded-lg flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
              Content Repurposing Studio
            </h1>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setContentIdea('')
              setResults(null)
              setError(null)
              setEditingContent({})
            }}
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            New Idea
          </Button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!results ? (
          // Dashboard - Input Screen
          <div className="space-y-8">
            {/* Hero Section */}
            <div className="text-center space-y-2">
              <h2 className="text-4xl font-bold text-gray-900">Transform Your Idea Into Multi-Platform Content</h2>
              <p className="text-lg text-gray-600">
                Generate 5 tweets, 1 LinkedIn post, 1 newsletter, and 1 Reddit post instantly
              </p>
            </div>

            {/* Input Card */}
            <Card className="border-purple-200 shadow-lg">
              <CardHeader>
                <CardTitle className="text-gray-900">Your Content Idea</CardTitle>
                <CardDescription>
                  Describe your core concept (50-500 characters recommended)
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Textarea
                  placeholder="Example: The importance of async communication in remote teams"
                  value={contentIdea}
                  onChange={(e) => {
                    setContentIdea(e.target.value)
                    setError(null)
                  }}
                  className="min-h-24 text-base"
                />
                <div className="flex justify-between items-center">
                  <span className={`text-sm ${contentIdea.length < 10 ? 'text-red-600' : contentIdea.length < 50 ? 'text-amber-600' : 'text-green-600'}`}>
                    {contentIdea.length} characters
                  </span>
                  <Button
                    onClick={generateContent}
                    disabled={loading || contentIdea.length < 10}
                    className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white"
                    size="lg"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4 mr-2" />
                        Generate Content
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {/* Quick Tips */}
            <div className="grid md:grid-cols-3 gap-4">
              <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
                <CardHeader>
                  <CardTitle className="text-sm text-gray-900">Best Practices</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="text-sm text-gray-700 space-y-1">
                    <li>Be specific and clear</li>
                    <li>Include context when needed</li>
                    <li>Mention key takeaways</li>
                  </ul>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
                <CardHeader>
                  <CardTitle className="text-sm text-gray-900">What You'll Get</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="text-sm text-gray-700 space-y-1">
                    <li>5 optimized tweets</li>
                    <li>1 professional LinkedIn post</li>
                    <li>1 newsletter article</li>
                  </ul>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-indigo-50 to-indigo-100 border-indigo-200">
                <CardHeader>
                  <CardTitle className="text-sm text-gray-900">Time Saved</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="text-sm text-gray-700 space-y-1">
                    <li>Generate in seconds</li>
                    <li>Edit before publishing</li>
                    <li>Download all at once</li>
                  </ul>
                </CardContent>
              </Card>
            </div>
          </div>
        ) : (
          // Results Screen
          <Dialog open={true} onOpenChange={() => setResults(null)}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-purple-600" />
                  Your Generated Content
                </DialogTitle>
                <DialogDescription>
                  Review and edit your content before publishing. {results.content_generation_summary?.total_content_pieces || 8} pieces generated.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                {/* Action Buttons */}
                <div className="flex gap-2">
                  <Button
                    onClick={downloadContent}
                    variant="outline"
                    className="flex-1"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Download All
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setResults(null)}
                    className="flex-1"
                  >
                    Back to Input
                  </Button>
                </div>

                {/* Tabs for different platforms */}
                <Tabs defaultValue="twitter" className="w-full">
                  <TabsList className="grid w-full grid-cols-4">
                    <TabsTrigger value="twitter" className="flex gap-1">
                      <Twitter className="w-4 h-4" />
                      <span className="hidden sm:inline">Tweets</span>
                    </TabsTrigger>
                    <TabsTrigger value="linkedin" className="flex gap-1">
                      <Linkedin className="w-4 h-4" />
                      <span className="hidden sm:inline">LinkedIn</span>
                    </TabsTrigger>
                    <TabsTrigger value="newsletter" className="flex gap-1">
                      <Mail className="w-4 h-4" />
                      <span className="hidden sm:inline">Email</span>
                    </TabsTrigger>
                    <TabsTrigger value="reddit" className="flex gap-1">
                      <MessageSquare className="w-4 h-4" />
                      <span className="hidden sm:inline">Reddit</span>
                    </TabsTrigger>
                  </TabsList>

                  {/* Twitter Content */}
                  <TabsContent value="twitter" className="space-y-4 mt-4">
                    {results.aggregated_content?.twitter?.tweets?.map((tweet: any, idx: number) => (
                      <Card key={idx} className="border-blue-200">
                        <CardHeader>
                          <div className="flex items-start justify-between">
                            <div>
                              <CardTitle className="text-base text-gray-900">Tweet {idx + 1}</CardTitle>
                              <CardDescription className="space-x-2 mt-1">
                                <Badge variant="outline">{tweet.angle}</Badge>
                                <Badge variant="outline" className="bg-blue-50">{tweet.character_count}/280</Badge>
                              </CardDescription>
                            </div>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => copyToClipboard(editingContent[`tweet-${idx}`] || tweet.content)}
                            >
                              <Copy className="w-4 h-4" />
                            </Button>
                          </div>
                        </CardHeader>
                        <CardContent>
                          <Textarea
                            value={editingContent[`tweet-${idx}`] || tweet.content}
                            onChange={(e) => setEditingContent({ ...editingContent, [`tweet-${idx}`]: e.target.value })}
                            className="min-h-20 text-sm"
                          />
                          <div className="mt-2 flex gap-1 flex-wrap">
                            {tweet.hashtags?.map((tag: string, i: number) => (
                              <Badge key={i} variant="secondary" className="text-xs">{tag}</Badge>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </TabsContent>

                  {/* LinkedIn Content */}
                  <TabsContent value="linkedin" className="space-y-4 mt-4">
                    {results.aggregated_content?.linkedin?.post && (
                      <div className="space-y-4">
                        <Card className="border-blue-200">
                          <CardHeader>
                            <CardTitle className="text-gray-900 flex items-center justify-between">
                              LinkedIn Post
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  const fullContent = `${editingContent['linkedin-hook'] || results.aggregated_content.linkedin.post.hook}\n\n${editingContent['linkedin-body'] || results.aggregated_content.linkedin.post.body}\n\n${editingContent['linkedin-cta'] || results.aggregated_content.linkedin.post.call_to_action}`
                                  copyToClipboard(fullContent)
                                }}
                              >
                                <Copy className="w-4 h-4" />
                              </Button>
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="space-y-4">
                            <div>
                              <label className="text-sm font-semibold text-gray-700 mb-2 block">Hook</label>
                              <Textarea
                                value={editingContent['linkedin-hook'] || results.aggregated_content.linkedin.post.hook}
                                onChange={(e) => setEditingContent({ ...editingContent, 'linkedin-hook': e.target.value })}
                                className="min-h-16 text-sm"
                              />
                            </div>
                            <div>
                              <label className="text-sm font-semibold text-gray-700 mb-2 block">Body</label>
                              <Textarea
                                value={editingContent['linkedin-body'] || results.aggregated_content.linkedin.post.body}
                                onChange={(e) => setEditingContent({ ...editingContent, 'linkedin-body': e.target.value })}
                                className="min-h-24 text-sm"
                              />
                            </div>
                            <div>
                              <label className="text-sm font-semibold text-gray-700 mb-2 block">Call to Action</label>
                              <Textarea
                                value={editingContent['linkedin-cta'] || results.aggregated_content.linkedin.post.call_to_action}
                                onChange={(e) => setEditingContent({ ...editingContent, 'linkedin-cta': e.target.value })}
                                className="min-h-12 text-sm"
                              />
                            </div>
                            <div className="flex gap-1 flex-wrap">
                              {results.aggregated_content.linkedin.post.hashtags?.map((tag: string, i: number) => (
                                <Badge key={i} variant="secondary" className="text-xs">{tag}</Badge>
                              ))}
                            </div>
                          </CardContent>
                        </Card>
                      </div>
                    )}
                  </TabsContent>

                  {/* Newsletter Content */}
                  <TabsContent value="newsletter" className="space-y-4 mt-4">
                    {results.aggregated_content?.newsletter && (
                      <div className="space-y-4">
                        <Card className="border-green-200">
                          <CardHeader>
                            <CardTitle className="text-gray-900">Newsletter</CardTitle>
                          </CardHeader>
                          <CardContent className="space-y-4">
                            <div>
                              <label className="text-sm font-semibold text-gray-700 mb-2 block">Subject Line</label>
                              <Input
                                value={editingContent['newsletter-subject'] || results.aggregated_content.newsletter.subject_line}
                                onChange={(e) => setEditingContent({ ...editingContent, 'newsletter-subject': e.target.value })}
                                className="text-sm"
                              />
                            </div>

                            <div>
                              <label className="text-sm font-semibold text-gray-700 mb-2 block">Introduction</label>
                              <Textarea
                                value={editingContent['newsletter-intro'] || results.aggregated_content.newsletter.introduction}
                                onChange={(e) => setEditingContent({ ...editingContent, 'newsletter-intro': e.target.value })}
                                className="min-h-16 text-sm"
                              />
                            </div>

                            {results.aggregated_content.newsletter.body_sections?.map((section: any, idx: number) => (
                              <div key={idx} className="space-y-2 border-t pt-4">
                                <label className="text-sm font-semibold text-gray-700 mb-2 block">Section {idx + 1} Title</label>
                                <Input
                                  value={editingContent[`newsletter-section-${idx}-title`] || section.title}
                                  onChange={(e) => setEditingContent({ ...editingContent, [`newsletter-section-${idx}-title`]: e.target.value })}
                                  className="text-sm"
                                />
                                <label className="text-sm font-semibold text-gray-700 mb-2 block">Content</label>
                                <Textarea
                                  value={editingContent[`newsletter-section-${idx}-content`] || section.content}
                                  onChange={(e) => setEditingContent({ ...editingContent, [`newsletter-section-${idx}-content`]: e.target.value })}
                                  className="min-h-16 text-sm"
                                />
                              </div>
                            ))}
                          </CardContent>
                        </Card>
                      </div>
                    )}
                  </TabsContent>

                  {/* Reddit Content */}
                  <TabsContent value="reddit" className="space-y-4 mt-4">
                    {results.aggregated_content?.reddit?.reddit_post && (
                      <Card className="border-orange-200">
                        <CardHeader>
                          <CardTitle className="text-gray-900 flex items-center justify-between">
                            Reddit Post
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                const fullContent = `${editingContent['reddit-title'] || results.aggregated_content.reddit.reddit_post.title}\n\n${editingContent['reddit-body'] || results.aggregated_content.reddit.reddit_post.body}`
                                copyToClipboard(fullContent)
                              }}
                            >
                              <Copy className="w-4 h-4" />
                            </Button>
                          </CardTitle>
                          <CardDescription>
                            Suggested subreddit: <Badge variant="outline">{results.aggregated_content.reddit.reddit_post.suggested_subreddit}</Badge>
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div>
                            <label className="text-sm font-semibold text-gray-700 mb-2 block">Title</label>
                            <Input
                              value={editingContent['reddit-title'] || results.aggregated_content.reddit.reddit_post.title}
                              onChange={(e) => setEditingContent({ ...editingContent, 'reddit-title': e.target.value })}
                              className="text-sm"
                            />
                          </div>

                          <div>
                            <label className="text-sm font-semibold text-gray-700 mb-2 block">Post Content</label>
                            <Textarea
                              value={editingContent['reddit-body'] || results.aggregated_content.reddit.reddit_post.body}
                              onChange={(e) => setEditingContent({ ...editingContent, 'reddit-body': e.target.value })}
                              className="min-h-24 text-sm"
                            />
                          </div>

                          <div>
                            <label className="text-sm font-semibold text-gray-700 mb-2 block">Discussion Prompt</label>
                            <Textarea
                              value={editingContent['reddit-prompt'] || results.aggregated_content.reddit.reddit_post.discussion_prompt}
                              onChange={(e) => setEditingContent({ ...editingContent, 'reddit-prompt': e.target.value })}
                              className="min-h-16 text-sm"
                            />
                          </div>
                        </CardContent>
                      </Card>
                    )}
                  </TabsContent>
                </Tabs>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </main>
    </div>
  )
}
