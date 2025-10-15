import { createRxDatabase, RxCollection, RxDatabase } from 'rxdb'
import { getRxStorageDexie } from 'rxdb/plugins/storage-dexie'
import {
  EditorLearningPath,
  EditorLearningPathStep,
  EditorLearningPathStepBlock
} from '../types'

export interface StepBlockDoc extends EditorLearningPathStepBlock {}
export interface StepDoc extends EditorLearningPathStep {}
export interface LearningPathDoc extends EditorLearningPath {
  pendingSync: boolean
}

export interface LearningPathCollections {
  learning_paths: RxCollection<LearningPathDoc>
}

let dbPromise: Promise<RxDatabase<LearningPathCollections>> | null = null

const learningPathSchema = {
  title: 'learning-path-schema',
  version: 0,
  primaryKey: 'id',
  type: 'object',
  properties: {
    id: { type: 'string', maxLength: 128 },
    remoteId: { type: ['number', 'null'] as const },
    ownerId: { type: 'number' },
    title: { type: 'string', maxLength: 512 },
    description: { type: 'string' },
    isPublic: { type: 'boolean' },
    steps: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string', maxLength: 128 },
          remoteId: { type: ['number', 'null'] as const },
          title: { type: 'string', maxLength: 512 },
          order: { type: 'number' },
          blocks: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string', maxLength: 128 },
                remoteId: { type: ['number', 'null'] as const },
                order: { type: 'number' },
                blockType: {
                  type: 'string',
                  enum: ['text', 'image']
                },
                text: { type: ['string', 'null'] as const },
                image: { type: ['string', 'null'] as const },
                caption: { type: 'string' }
              },
              required: ['id', 'remoteId', 'order', 'blockType', 'caption'],
              additionalProperties: false
            }
          }
        },
        required: ['id', 'remoteId', 'title', 'order', 'blocks'],
        additionalProperties: false
      }
    },
    pendingSync: { type: 'boolean' },
    updatedAt: { type: 'string' }
  },
  required: [
    'id',
    'remoteId',
    'ownerId',
    'title',
    'description',
    'isPublic',
    'steps',
    'pendingSync',
    'updatedAt'
  ],
  additionalProperties: false
} as const

export async function getDatabase() {
  if (!dbPromise) {
    dbPromise = createRxDatabase<LearningPathCollections>({
      name: 'bodo_path_manager',
      storage: getRxStorageDexie()
    }).then(async (db) => {
      if (!db.collections.learning_paths) {
        await db.addCollections({
          learning_paths: {
            schema: learningPathSchema
          }
        })
      }
      return db
    })
  }
  return dbPromise
}
