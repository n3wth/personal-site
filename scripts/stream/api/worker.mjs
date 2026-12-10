import template from '../watch-page.html'
import openapi from './openapi.json'
import { videoWorker } from './http.mjs'

export default videoWorker(template, openapi)
