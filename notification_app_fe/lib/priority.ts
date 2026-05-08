import type { CampusNotification, NotificationType } from "./notifications";
import { parseTimestamp } from "./notifications";

const TYPE_WEIGHT: Record<NotificationType, number> = {
  Placement: 3,
  Result: 2,
  Event: 1
};

function getTypeWeight(type: NotificationType): number {
  return TYPE_WEIGHT[type] ?? 0;
}

function comparePriorityAscending(a: CampusNotification, b: CampusNotification): number {
  const weightDelta = getTypeWeight(a.Type) - getTypeWeight(b.Type);

  if (weightDelta !== 0) {
    return weightDelta;
  }

  const timeDelta = parseTimestamp(a.Timestamp) - parseTimestamp(b.Timestamp);

  if (timeDelta !== 0) {
    return timeDelta;
  }

  return a.ID.localeCompare(b.ID);
}

export function comparePriorityDescending(a: CampusNotification, b: CampusNotification): number {
  return comparePriorityAscending(b, a);
}

class TopPriorityHeap {
  private readonly values: CampusNotification[] = [];

  constructor(private readonly limit: number) {}

  insert(notification: CampusNotification) {
    if (this.limit <= 0) {
      return;
    }

    if (this.values.length < this.limit) {
      this.values.push(notification);
      this.bubbleUp(this.values.length - 1);
      return;
    }

    if (comparePriorityAscending(notification, this.values[0]) > 0) {
      this.values[0] = notification;
      this.bubbleDown(0);
    }
  }

  toSortedArray(): CampusNotification[] {
    return [...this.values].sort(comparePriorityDescending);
  }

  private bubbleUp(index: number) {
    let currentIndex = index;

    while (currentIndex > 0) {
      const parentIndex = Math.floor((currentIndex - 1) / 2);

      if (comparePriorityAscending(this.values[currentIndex], this.values[parentIndex]) >= 0) {
        break;
      }

      [this.values[currentIndex], this.values[parentIndex]] = [
        this.values[parentIndex],
        this.values[currentIndex]
      ];
      currentIndex = parentIndex;
    }
  }

  private bubbleDown(index: number) {
    let currentIndex = index;

    while (true) {
      const leftChild = currentIndex * 2 + 1;
      const rightChild = currentIndex * 2 + 2;
      let smallestIndex = currentIndex;

      if (
        leftChild < this.values.length &&
        comparePriorityAscending(this.values[leftChild], this.values[smallestIndex]) < 0
      ) {
        smallestIndex = leftChild;
      }

      if (
        rightChild < this.values.length &&
        comparePriorityAscending(this.values[rightChild], this.values[smallestIndex]) < 0
      ) {
        smallestIndex = rightChild;
      }

      if (smallestIndex === currentIndex) {
        break;
      }

      [this.values[currentIndex], this.values[smallestIndex]] = [
        this.values[smallestIndex],
        this.values[currentIndex]
      ];
      currentIndex = smallestIndex;
    }
  }
}

export function getTopPriorityNotifications(
  notifications: CampusNotification[],
  limit = 10
): CampusNotification[] {
  const heap = new TopPriorityHeap(limit);

  for (const notification of notifications) {
    heap.insert(notification);
  }

  return heap.toSortedArray();
}

export function sortNotificationsByRecency(notifications: CampusNotification[]): CampusNotification[] {
  return [...notifications].sort((a, b) => parseTimestamp(b.Timestamp) - parseTimestamp(a.Timestamp));
}
