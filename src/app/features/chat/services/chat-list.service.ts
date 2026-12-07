import {Injectable} from '@angular/core';
import {BehaviorSubject, firstValueFrom, Observable} from 'rxjs';
import {LocalStorageService} from '../../../core/services/local-storage.service';
import {ChatService} from './chat.service';
import {ChatListItem} from '../models/chat.model';

@Injectable({providedIn: 'root'})
export class ChatListService {
    private chats: ChatListItem[] = [];
    private chatsSubject = new BehaviorSubject<ChatListItem[]>([]);
    private selectedChatIdSubject = new BehaviorSubject<string | null>(null);
    private canCreateChatSubject = new BehaviorSubject<boolean>(false);

    public chats$: Observable<ChatListItem[]> = this.chatsSubject.asObservable();
    public selectedChatId$: Observable<string | null> = this.selectedChatIdSubject.asObservable();
    public canCreateChat$: Observable<boolean> = this.canCreateChatSubject.asObservable();

    constructor(private chatService: ChatService, private localStorageService: LocalStorageService) {
    }

    public async init(): Promise<void> {
        const params = new URLSearchParams(window.location.search);
        const requested = params.get('chat_id');
        if (params.get('topic_entry') === '1' && !requested) return;
        await this.refresh();
        if (requested && !this.chats.some((chat) => chat.id === requested)) {
            throw new Error('Chat not found or access denied');
        }
        const previous = this.localStorageService.getChatId();
        const selected = requested || this.chats.find((chat) => chat.id === previous)?.id || this.chats[0]?.id;
        if (selected) {
            this.selectChat(selected);
        } else {
            await this.createChat();
        }
    }

    public async refresh(): Promise<void> {
        const list = await firstValueFrom(this.chatService.getList());
        this.chats = list.chats;
        this.chatsSubject.next(this.chats);
        this.canCreateChatSubject.next(true);
    }

    public isOnlyChat(chatId: string): boolean {
        return this.chats.length === 1 && this.chats[0].id === chatId;
    }

    public notifyShell(): void {
        if (window.parent !== window) {
            window.parent.postMessage({type: 'aizaschita:chats-changed'}, window.location.origin);
        }
    }

    public selectChat(chatId: string): void {
        if (!this.chats.some((chat) => chat.id === chatId)) {
            throw new Error('Chat access denied');
        }
        if (this.selectedChatIdSubject.value === chatId) {
            return;
        }
        this.localStorageService.setChatId(chatId);
        this.selectedChatIdSubject.next(chatId);
        const url = new URL(window.location.href);
        url.searchParams.set('chat_id', chatId);
        window.history.replaceState(null, '', url);
    }

    public async createChat(select = true): Promise<string> {
        const chatId = await this.chatService.startChat();
        this.chats = [{id: chatId, name: 'Новый чат'}, ...this.chats];
        this.chatsSubject.next(this.chats);
        if (select) this.selectChat(chatId);
        else {
            this.localStorageService.setChatId(chatId);
            const url = new URL(window.location.href); url.searchParams.set('chat_id', chatId);
            window.history.replaceState(null, '', url);
        }
        this.notifyShell();
        return chatId;
    }
}
